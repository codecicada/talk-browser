// Checks the App Store listing metadata in appinfo/info.xml: every screenshot
// URL points at an image the repository holds under docs/screenshots/ on
// main, within the store's 2 MiB limit, and the description uses the app's
// name. Schema validation itself runs in the CI build job (xmllint).
import { existsSync, readFileSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const appRoot = fileURLToPath(new URL('../../', import.meta.url))
const repoRoot = fileURLToPath(new URL('../../../', import.meta.url))
const info = readFileSync(appRoot + 'appinfo/info.xml', 'utf8')
const RAW_PREFIX = 'https://raw.githubusercontent.com/codecicada/talk-browser/main/'

describe('App Store metadata', () => {
	const screenshots = [...info.matchAll(/<screenshot[^>]*>([^<]+)<\/screenshot>/g)].map((m) => m[1].trim())

	// The store shows the first one as the listing's main image.
	it('lists one screenshot per main view, Overview first', () => {
		expect(screenshots.map((url) => url.split('/').pop()))
			.toEqual(['overview.png', 'media.png', 'links.png', 'locations.png'])
	})

	it.each(screenshots)('%s is a repository file of at most 2 MiB', (url) => {
		expect(url.startsWith(RAW_PREFIX + 'docs/screenshots/'), url).toBe(true)
		const file = repoRoot + url.slice(RAW_PREFIX.length)
		expect(existsSync(file), `${file} is missing`).toBe(true)
		expect(statSync(file).size).toBeLessThanOrEqual(2 * 1024 * 1024)
	})

	it('names the app Talk Browser in the description', () => {
		const description = info.match(/<description>([\s\S]*?)<\/description>/)?.[1] ?? ''
		expect(description).toContain('Talk Browser')
		expect(description).not.toContain('Talk Content Browser')
	})

	it('links the website and bug tracker to the public repository', () => {
		expect(info).toContain('<website>https://github.com/codecicada/talk-browser</website>')
		expect(info).toContain('<bugs>https://github.com/codecicada/talk-browser/issues</bugs>')
	})
})
