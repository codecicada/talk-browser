module.exports = {
	root: true,
	extends: [
		'@nextcloud',
	],
	rules: {
		// Allow console during development
		'no-console': process.env.NODE_ENV === 'production' ? 'warn' : 'off',
	},
	overrides: [
		{
			// Local factories in a test file are used only there, and the
			// describe/it names document them. Shared helpers keep this rule.
			files: ['**/*.test.js', '**/*.spec.js'],
			rules: {
				'jsdoc/require-jsdoc': 'off',
			},
		},
		{
			// tests/e2e/ is its own npm package, and the lint job installs only
			// talk_browser/ dependencies, so @playwright/test cannot resolve.
			files: ['tests/e2e/**'],
			rules: {
				'import/no-unresolved': ['error', { ignore: ['^@playwright/test$'] }],
				'n/no-missing-import': ['error', { allowModules: ['@playwright/test'] }],
			},
		},
		{
			// A CLI script run with `node seed.mjs`, not a published bin.
			files: ['tests/e2e/seed.mjs'],
			rules: {
				'n/shebang': 'off',
				'n/no-process-exit': 'off',
			},
		},
	],
}
