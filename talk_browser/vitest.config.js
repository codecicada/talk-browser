import { defineConfig } from 'vitest/config'
import { compileScript, compileTemplate, parse, rewriteDefault } from 'vue/compiler-sfc'

/**
 * Minimal Vue 2.7 single-file component transform for Vitest.
 *
 * Webpack builds the app with vue-loader; this plugin only lets component
 * tests import `.vue` files. It compiles the script and template with the
 * compiler Vue 2.7 ships and drops <style> blocks, which tests never need.
 * (@vitejs/plugin-vue2 does not support the Vite version Vitest 4 uses.)
 */
function vue2Sfc() {
	return {
		name: 'talk-browser:vue2-sfc',
		enforce: 'pre',
		transform(source, id) {
			if (!id.endsWith('.vue')) return null
			const descriptor = parse({ source, filename: id, sourceMap: false })
			for (const block of [descriptor.template, descriptor.script, descriptor.scriptSetup]) {
				if (block && (block.src || (block.lang && block.lang !== 'js'))) {
					throw new Error(`${id}: <${block.type} lang/src> is not supported by the test transform`)
				}
			}
			const script = descriptor.script || descriptor.scriptSetup
				? compileScript(descriptor, { id })
				: { content: 'export default {}', bindings: undefined }
			let code = rewriteDefault(script.content, '__sfc__')
			if (descriptor.template) {
				const template = compileTemplate({
					source: descriptor.template.content,
					filename: id,
					isFunctional: Boolean(descriptor.template.attrs.functional),
					bindings: script.bindings,
					prettify: false,
				})
				if (template.errors.length) {
					throw new Error(`${id}: ${template.errors.join('\n')}`)
				}
				code += `\n${template.code}\n__sfc__.render = render\n__sfc__.staticRenderFns = staticRenderFns\n`
			}
			code += '\nexport default __sfc__\n'
			return { code, map: null }
		},
	}
}

export default defineConfig({
	plugins: [vue2Sfc()],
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
