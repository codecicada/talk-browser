// Shared constants and helpers for the seed script and the specs.
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))

// Dev-only credentials from docker-compose.yml.
export const NC_USER = process.env.NC_USER ?? 'admin'
export const NC_PASSWORD = process.env.NC_PASSWORD ?? 'admin'
export const BASE_URL = (process.env.BASE_URL ?? 'http://localhost:8080').replace(/\/$/, '')

export const CONVERSATION_NAME = 'E2E fixture'
// An empty second conversation, for flows that switch between two. Its name
// must not contain CONVERSATION_NAME: role queries match names by substring.
export const CONVERSATION_NAME_B = 'E2E second room'
export const LINK_URL = 'https://example.com/e2e-link'
export const IMAGE_NAME = 'e2e-pixel.png'
export const FILE_NAME = 'e2e-notes.txt'

export const SEED_FILE = join(here, '.seed.json')
export const AUTH_FILE = join(here, '.auth', 'admin.json')

// Every tab id, in the order of the tab bar (src/constants.js TABS).
export const TAB_IDS = ['overview', 'media', 'file', 'audio', 'voice', 'links', 'location', 'other']

/** @return {{ token: string, tokenB: string, linkMessageId: number }} */
export function readSeed() {
	return JSON.parse(readFileSync(SEED_FILE, 'utf8'))
}

/**
 * The app URL for a conversation and tab. The dev stack serves pretty URLs;
 * the app reads this form and the /index.php/ form, and writes this one.
 *
 * @param {string} [token] conversation token; none gives the app root
 * @param {string} [tab] tab id, `overview` when omitted
 * @return {string} the path, relative to the base URL
 */
export function appPath(token, tab) {
	if (!token) return '/apps/talk_browser/'
	return `/apps/talk_browser/${encodeURIComponent(token)}/${tab ?? 'overview'}`
}

/**
 * A URL matcher for `/apps/talk_browser/{token}/{tab}`.
 *
 * @param {string} token conversation token
 * @param {string} tab tab id
 * @return {RegExp} matches a URL that ends with that path
 */
export function appUrlPattern(token, tab) {
	const escaped = encodeURIComponent(token).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
	return new RegExp(`/apps/talk_browser/${escaped}/${tab}$`)
}

/**
 * The tab button for an id.
 *
 * @param {import('@playwright/test').Page} page page showing the app
 * @param {string} id tab id, one of `TAB_IDS`
 * @return {import('@playwright/test').Locator} the tab button
 */
export function tab(page, id) {
	return page.locator(`#tb-tab-${id}`)
}
