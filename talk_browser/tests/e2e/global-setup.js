// Log in once as the dev admin and save the session for every spec.
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { chromium } from '@playwright/test'
import { AUTH_FILE, NC_PASSWORD, NC_USER } from './helpers.js'

/**
 * Log in through the Nextcloud login form and save the session to `AUTH_FILE`.
 *
 * @param {import('@playwright/test').FullConfig} config Playwright config; the first project gives the base URL
 */
export default async function globalSetup(config) {
	const { baseURL } = config.projects[0].use
	mkdirSync(dirname(AUTH_FILE), { recursive: true })

	const browser = await chromium.launch()
	try {
		const page = await browser.newPage({ baseURL })
		await page.goto('/login')
		await page.locator('input[name="user"]').fill(NC_USER)
		await page.locator('input[name="password"]').fill(NC_PASSWORD)
		await page.locator('button[type="submit"], input[type="submit"]').first().click()
		// Any page outside /login means the session is established.
		await page.waitForURL(url => !url.pathname.includes('/login'), { timeout: 60_000 })
		await page.context().storageState({ path: AUTH_FILE })
	} finally {
		await browser.close()
	}
}
