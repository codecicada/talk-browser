import { expect, test } from '@playwright/test'
import { CONVERSATION_NAME, appPath, readSeed, tab } from '../helpers.js'

// The overview renders `item.id` for every media item. A `null` item from the
// server is a real render error, which ErrorBoundary must catch.
test('a component error shows the error boundary, not a blank page', async ({ page }) => {
	const { token } = readSeed()
	const errors = []
	page.on('console', msg => {
		if (msg.type() === 'error') errors.push(msg.text())
	})
	await page.route('**/share/overview**', route => route.fulfill({
		status: 200,
		contentType: 'application/json',
		body: JSON.stringify({ ocs: { meta: { status: 'ok', statuscode: 200 }, data: { media: [null] } } }),
	}))

	await page.goto(appPath(token, 'overview'))

	await expect(page.getByText('Something went wrong')).toBeVisible()
	await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible()
	await expect(tab(page, 'overview')).toHaveCount(0)
	expect(errors.some(text => text.includes('ErrorBoundary caught error'))).toBe(true)

	// The navigation outside the boundary still works.
	await expect(page.getByRole('option', { name: CONVERSATION_NAME })).toBeVisible()
	await expect(page.getByRole('textbox', { name: 'Search conversations' })).toBeEditable()
})
