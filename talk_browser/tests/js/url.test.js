// Unit tests for the URL safety helpers in src/utils/url.js. They guard every
// href, window.open target and WebDAV src built from Talk API data.
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getRootUrl } from '@nextcloud/router'
import { safeFileId, safeUrl, safeWebdavUrl } from '../../src/utils/url.js'

vi.mock('@nextcloud/router', () => ({
	getRootUrl: vi.fn(() => ''),
}))

describe('safeUrl', () => {
	it.each([
		'https://example.com/path?q=1#h',
		'http://example.com',
		'HTTPS://X',
	])('accepts %s unchanged', (url) => {
		expect(safeUrl(url)).toBe(url)
	})

	it.each([
		'javascript:alert(1)',
		' javascript:alert(1)',
		'data:text/html,<script>alert(1)</script>',
		'vbscript:msgbox(1)',
		'ftp://example.com/file',
		'file:///etc/passwd',
		'not-a-url',
		'//example.com',
	])('rejects %s', (url) => {
		expect(safeUrl(url)).toBeNull()
	})

	it.each([null, undefined, ''])('returns null for %j', (url) => {
		expect(safeUrl(url)).toBeNull()
	})
})

describe('safeWebdavUrl', () => {
	beforeEach(() => {
		getRootUrl.mockReturnValue('')
	})

	it('builds the WebDAV URL under the root', () => {
		expect(safeWebdavUrl('admin/files/photo.jpg')).toBe('/remote.php/webdav/admin/files/photo.jpg')
	})

	it('prefixes a sub-path root', () => {
		getRootUrl.mockReturnValue('/nextcloud')
		expect(safeWebdavUrl('a/b.mp3')).toBe('/nextcloud/remote.php/webdav/a/b.mp3')
	})

	it('encodes each segment and keeps the / separators', () => {
		expect(safeWebdavUrl('admin/my dir/my file (1)#?.jpg'))
			.toBe('/remote.php/webdav/admin/my%20dir/my%20file%20(1)%23%3F.jpg')
	})

	it('leaves an already-encoded %2e%2e segment encoded', () => {
		expect(safeWebdavUrl('admin/%2e%2e/secret')).toBe('/remote.php/webdav/admin/%252e%252e/secret')
	})

	it.each([
		'admin/../etc/passwd',
		'..',
		'admin/..',
		'./admin/files',
		'admin/./files',
		'.',
	])('rejects the dot segment in %s', (path) => {
		expect(safeWebdavUrl(path)).toBe('')
	})

	it.each([null, undefined, ''])('returns an empty string for %j', (path) => {
		expect(safeWebdavUrl(path)).toBe('')
	})

	it.each(['/a', 'a/'])('trims the slash around %s', (path) => {
		expect(safeWebdavUrl(path)).toBe('/remote.php/webdav/a')
	})

	it.each(['a//b', '/', '//'])('rejects the empty segment in %s', (path) => {
		expect(safeWebdavUrl(path)).toBe('')
	})

	it('keeps the separators of a nested relative path under a sub-path root', () => {
		getRootUrl.mockReturnValue('/nextcloud')
		expect(safeWebdavUrl('Talk/sub/photo.jpg')).toBe('/nextcloud/remote.php/webdav/Talk/sub/photo.jpg')
	})
})

describe('safeFileId', () => {
	it.each([
		['12', '12'],
		[12, '12'],
		[0, '0'],
		['0', '0'],
		[' 12 ', '12'],
	])('accepts %j as %j', (id, expected) => {
		expect(safeFileId(id)).toBe(expected)
	})

	it.each([
		'12abc',
		'abc',
		-1,
		'-1',
		1.5,
		'1.5',
		' ',
		'012',
		'1e3',
		Number.NaN,
		Infinity,
	])('rejects %j', (id) => {
		expect(safeFileId(id)).toBeNull()
	})

	it.each([null, undefined, ''])('returns null for %j', (id) => {
		expect(safeFileId(id)).toBeNull()
	})
})
