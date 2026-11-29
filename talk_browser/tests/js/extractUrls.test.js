// Unit tests for extractUrls in src/api/talk.js, which finds the links the
// Links tab shows in Talk message text.
import { describe, expect, it, vi } from 'vitest'
import { extractUrls } from '../../src/api/talk.js'

// talk.js also holds the network helpers; stub their imports.
vi.mock('@nextcloud/axios', () => ({ default: { get: vi.fn() } }))
vi.mock('@nextcloud/router', () => ({
	getRootUrl: vi.fn(() => ''),
	generateUrl: vi.fn((path) => path),
}))

describe('extractUrls', () => {
	it('finds http and https URLs in text', () => {
		expect(extractUrls('Check https://example.com/a?b=1 and http://x.org for info'))
			.toEqual(['https://example.com/a?b=1', 'http://x.org'])
	})

	it('matches the scheme case-insensitively', () => {
		expect(extractUrls('see HTTPS://EXAMPLE.COM')).toEqual(['HTTPS://EXAMPLE.COM'])
	})

	it.each(['.', ',', ';', ':', '!', '?', ')', '\''])('strips a trailing %s', (punct) => {
		expect(extractUrls(`see https://example.com/x${punct}`)).toEqual(['https://example.com/x'])
	})

	it('strips a run of trailing punctuation', () => {
		expect(extractUrls('(visit https://example.com/x).')).toEqual(['https://example.com/x'])
	})

	it.each(['"', '>', '<'])('ends a URL at %s', (delimiter) => {
		expect(extractUrls(`<a href="https://example.com/x${delimiter}y`)).toEqual(['https://example.com/x'])
	})

	it('keeps punctuation inside a URL', () => {
		expect(extractUrls('https://example.com/a.b,c;d:e!f?g)h\'i end'))
			.toEqual(['https://example.com/a.b,c;d:e!f?g)h\'i'])
	})

	it('removes duplicates, also after stripping, in first-seen order', () => {
		expect(extractUrls('https://b.com https://a.com and https://a.com. again https://b.com'))
			.toEqual(['https://b.com', 'https://a.com'])
	})

	it.each(['no links here', '', 'ftp://example.com www.example.com'])('returns [] for %j', (text) => {
		expect(extractUrls(text)).toEqual([])
	})
})
