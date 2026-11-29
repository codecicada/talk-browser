// Unit tests for the app path helpers in src/utils/path.js. Nextcloud serves
// every app page with and without /index.php/, under an optional subdirectory
// web root; deep links in either form must open the right conversation and tab.
import { describe, expect, it } from 'vitest'
import { buildAppPath, parseAppPath } from '../../src/utils/path.js'

const TABS = ['overview', 'media', 'file', 'audio', 'voice', 'links', 'location', 'other']

describe('parseAppPath', () => {
	describe.each([
		['no web root', ''],
		['a subdirectory web root', '/nextcloud'],
	])('with %s', (_, root) => {
		it.each([
			['pretty', `${root}/apps/talk_browser`],
			['front-controller', `${root}/index.php/apps/talk_browser`],
		])('reads token and tab from the %s form', (_, prefix) => {
			expect(parseAppPath(`${prefix}/abc123xy/links`, root, TABS)).toEqual({ token: 'abc123xy', tab: 'links' })
			expect(parseAppPath(`${prefix}/abc123xy/file`, root, TABS)).toEqual({ token: 'abc123xy', tab: 'file' })
		})

		it.each([
			['pretty', `${root}/apps/talk_browser`],
			['front-controller', `${root}/index.php/apps/talk_browser`],
		])('reads no conversation from the %s app root', (_, prefix) => {
			expect(parseAppPath(prefix, root, TABS)).toEqual({ token: null, tab: null })
			expect(parseAppPath(`${prefix}/`, root, TABS)).toEqual({ token: null, tab: null })
		})
	})

	it('reads an unknown tab as no tab', () => {
		expect(parseAppPath('/index.php/apps/talk_browser/abc123xy/invalid', '', TABS))
			.toEqual({ token: 'abc123xy', tab: null })
	})

	it('reads a token with a trailing slash and no tab', () => {
		expect(parseAppPath('/index.php/apps/talk_browser/abc123xy/', '', TABS))
			.toEqual({ token: 'abc123xy', tab: null })
		expect(parseAppPath('/apps/talk_browser/abc123xy/links/', '', TABS))
			.toEqual({ token: 'abc123xy', tab: 'links' })
	})

	it('decodes a percent-encoded token', () => {
		expect(parseAppPath('/apps/talk_browser/a%20b/media', '', TABS)).toEqual({ token: 'a b', tab: 'media' })
	})

	it('reads a malformed percent-escape as no conversation', () => {
		expect(parseAppPath('/apps/talk_browser/%E0%A4%A/media', '', TABS)).toEqual({ token: null, tab: 'media' })
	})

	it.each([
		'/other/apps/talk_browser/abc123xy/links',
		'/apps/talk_browserx/abc123xy/links',
		'/nextcloud/apps/talk_browser/abc123xy/links',
		'/index.php/index.php/apps/talk_browser/abc123xy/links',
	])('reads %s as no conversation (prefix not at the start)', (pathname) => {
		expect(parseAppPath(pathname, '', TABS)).toEqual({ token: null, tab: null })
	})

	it('escapes regular expression characters in the web root', () => {
		expect(parseAppPath('/nc.1/apps/talk_browser/abc123xy/links', '/nc.1', TABS))
			.toEqual({ token: 'abc123xy', tab: 'links' })
		expect(parseAppPath('/ncx1/apps/talk_browser/abc123xy/links', '/nc.1', TABS))
			.toEqual({ token: null, tab: null })
	})

	it('matches a web root that the pathname percent-encodes', () => {
		expect(parseAppPath('/my%20cloud/index.php/apps/talk_browser/abc123xy/links', '/my cloud', TABS))
			.toEqual({ token: 'abc123xy', tab: 'links' })
	})
})

describe('buildAppPath', () => {
	it('builds the conversation and tab path under the base', () => {
		expect(buildAppPath('/nextcloud/apps/talk_browser', 'abc123xy', 'links'))
			.toBe('/nextcloud/apps/talk_browser/abc123xy/links')
	})

	it('defaults the tab to overview and encodes the token', () => {
		expect(buildAppPath('/apps/talk_browser', 'a b', null)).toBe('/apps/talk_browser/a%20b/overview')
	})

	it('builds the app root without a token', () => {
		expect(buildAppPath('/index.php/apps/talk_browser', null, 'links')).toBe('/index.php/apps/talk_browser/')
	})
})
