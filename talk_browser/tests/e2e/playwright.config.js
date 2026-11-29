import { defineConfig, devices } from '@playwright/test'
import { AUTH_FILE } from './helpers.js'

// The dev stack from docker-compose.yml. Override for a stack on another
// port, e.g. BASE_URL=http://localhost:18080.
const baseURL = process.env.BASE_URL ?? 'http://localhost:8080'

export default defineConfig({
	testDir: './specs',
	globalSetup: './global-setup.js',
	// One Nextcloud, one admin session: keep the flows sequential.
	workers: 1,
	fullyParallel: false,
	forbidOnly: !!process.env.CI,
	retries: process.env.CI ? 1 : 0,
	timeout: 60_000,
	expect: { timeout: 15_000 },
	reporter: process.env.CI
		? [['list'], ['html', { open: 'never' }]]
		: [['list']],
	use: {
		baseURL,
		storageState: AUTH_FILE,
		trace: 'retain-on-failure',
		screenshot: 'only-on-failure',
	},
	projects: [
		{ name: 'chromium', use: { ...devices['Desktop Chrome'] } },
	],
})
