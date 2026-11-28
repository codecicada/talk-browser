// Checks the settings-modal licence contract: the licence the app declares in
// appinfo/info.xml and shows in Settings → About (via PageController's
// `app-licence` initial state) must be the one in the repository LICENSE file.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const appRoot = fileURLToPath(new URL('../../', import.meta.url))
const read = (path) => readFileSync(appRoot + path, 'utf8')

describe('licence', () => {
	it('LICENSE is the MIT License', () => {
		expect(read('../LICENSE').split('\n')[0].trim()).toBe('MIT License')
	})

	it('info.xml declares MIT', () => {
		const licence = read('appinfo/info.xml').match(/<licence>([^<]*)<\/licence>/)?.[1]
		expect(licence).toBe('MIT')
	})

	it('PageController provides MIT as app-licence', () => {
		const licence = read('lib/Controller/PageController.php')
			.match(/provideInitialState\(\s*'app-licence'\s*,\s*'([^']*)'\s*\)/)?.[1]
		expect(licence).toBe('MIT')
	})
})
