module.exports = {
	root: true,
	extends: [
		'@nextcloud',
	],
	rules: {
		// Allow console during development
		'no-console': process.env.NODE_ENV === 'production' ? 'warn' : 'off',
	},
}
