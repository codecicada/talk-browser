import { defineConfig } from 'vitest/config'

export default defineConfig({
	test: {
		include: ['tests/js/**/*.test.js'],
		environment: 'node',
		globals: true,
		coverage: {
			provider: 'v8',
			// Gate only the pure helpers; src/api/talk.js also holds network code.
			include: ['src/utils/**'],
			reporter: ['text'],
			// Branches are the target; the other metrics also catch an
			// untested helper that has no branches at all.
			thresholds: {
				branches: 100,
				functions: 100,
				lines: 100,
				statements: 100,
			},
		},
	},
	resolve: {
		alias: {
			// Vue 2.7 ships its own composition API — alias vue-demi to it
			'vue-demi': 'vue/dist/vue.runtime.common.js',
		},
	},
})
