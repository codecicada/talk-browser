import { expect, test } from '@playwright/test'
import { BASE_URL, CONVERSATION_NAME, LINK_URL, appPath, readSeed, tab } from '../helpers.js'

// Nextcloud also serves app pages through the front controller; old bookmarks
// and server-side links keep the /index.php/ form.
test('a deep link to /index.php/apps/talk_browser/{token}/links opens the Links tab', async ({ page }) => {
	const { token } = readSeed()
	await page.goto(`/index.php${appPath(token, 'links')}`)

	await expect(page.getByRole('heading', { level: 1, name: CONVERSATION_NAME })).toBeVisible()
	await expect(tab(page, 'links')).toHaveAttribute('aria-selected', 'true')
	await expect(tab(page, 'overview')).not.toHaveAttribute('aria-selected', 'true')
	await expect(page.locator('.link-list__url', { hasText: LINK_URL })).toBeVisible()
	// The app keeps writing the form generateUrl returns: the pretty one here
	await expect(page).toHaveURL(`${BASE_URL}${appPath(token, 'links')}`)
})
