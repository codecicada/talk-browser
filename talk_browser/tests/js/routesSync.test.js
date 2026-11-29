// Checks the url-routing contract: the tab ids are written by hand in three
// places — `$tabPattern` in appinfo/routes.php, `TABS[].id` in src/constants.js
// and `VALID_TABS` in src/App.vue — and the three sets must be identical, or a
// deep link `/{token}/{tab}` returns 404 on reload or falls back to overview.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { TABS } from '../../src/constants.js'

const appRoot = fileURLToPath(new URL('../../', import.meta.url))
const read = (path) => readFileSync(appRoot + path, 'utf8')

const routes = read('appinfo/routes.php')

// Reads a `$name = '...';` string assignment from routes.php.
const phpPattern = (name) => {
	const value = routes.match(new RegExp(`\\$${name}\\s*=\\s*'([^']*)'\\s*;`))?.[1]
	if (value === undefined) {
		throw new Error(`$${name} not found in appinfo/routes.php`)
	}
	return value
}

// Lists the ids in `b` that are missing from `a`.
const missing = (a, b) => [...b].filter((id) => !a.includes(id)).sort()

const tabIds = TABS.map((tab) => tab.id)
const routeTabs = phpPattern('tabPattern').split('|')
const appTabs = [...read('src/App.vue')
	.match(/const VALID_TABS\s*=\s*\[([^\]]*)\]/)?.[1]
	.matchAll(/'([^']*)'/g) ?? []]
	.map((match) => match[1])

describe('routes sync', () => {
	it('constants.js defines tab ids', () => {
		expect(tabIds.length).toBeGreaterThan(0)
	})

	it('every TABS[].id is in $tabPattern in appinfo/routes.php', () => {
		expect(missing(routeTabs, tabIds), 'add these ids to $tabPattern in appinfo/routes.php').toEqual([])
	})

	it('every $tabPattern id is a TABS[].id in src/constants.js', () => {
		expect(missing(tabIds, routeTabs), 'remove these ids from $tabPattern or add them to TABS in src/constants.js').toEqual([])
	})

	it('VALID_TABS in src/App.vue lists exactly the TABS[].id values', () => {
		expect(appTabs.length, 'VALID_TABS not found in src/App.vue').toBeGreaterThan(0)
		expect(missing(appTabs, tabIds), 'add these ids to VALID_TABS in src/App.vue').toEqual([])
		expect(missing(tabIds, appTabs), 'remove these ids from VALID_TABS in src/App.vue').toEqual([])
	})

	it('no /api/* endpoint can be matched by the {token} routes', () => {
		// Built the way Symfony compiles the two token routes: each requirement
		// is anchored to its own path segment.
		const token = phpPattern('tokenPattern')
		const tab = phpPattern('tabPattern')
		const tokenRoutes = [
			new RegExp(`^/(?:${token})$`),
			new RegExp(`^/(?:${token})/(?:${tab})$`),
		]
		const apiUrls = [...routes.matchAll(/'url'\s*=>\s*'(\/api\/[^']*)'/g)].map((match) => match[1])
		// A placeholder such as /api/{type} is tried with every tab id.
		const requests = (url) => url.includes('{')
			? routeTabs.map((id) => url.replace(/\{\w+\}/g, id))
			: [url]
		expect(apiUrls.length, 'no /api/ route found in appinfo/routes.php').toBeGreaterThan(0)
		expect(apiUrls.filter((url) => requests(url).some((path) => tokenRoutes.some((route) => route.test(path)))),
			'these /api/ endpoints are shadowed by /{token} or /{token}/{tab}').toEqual([])
		expect(tokenRoutes[0].test('/abc123xy'), '$tokenPattern must match a Talk token').toBe(true)
	})
})
