// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from './mount.js'
import ErrorBoundary from '../../../src/components/ErrorBoundary.vue'

vi.mock('@nextcloud/vue', () => import('./stubs.js').then(m => m.ncVue))
vi.mock('@nextcloud/l10n', () => import('./stubs.js').then(m => m.l10n))

// The child reads this flag at render time, so a test decides whether it throws.
const state = { shouldThrow: false, mounts: 0 }

const Child = {
	name: 'Child',
	mounted() {
		state.mounts++
	},
	render(h) {
		if (state.shouldThrow) {
			throw new Error('child render failed')
		}
		return h('p', { class: 'child' }, 'child content')
	},
}

function mountBoundary() {
	return mount(ErrorBoundary, { slots: { default: Child } })
}

describe('ErrorBoundary', () => {
	let consoleError

	beforeEach(() => {
		state.shouldThrow = false
		state.mounts = 0
		consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
	})

	afterEach(() => {
		consoleError.mockRestore()
	})

	it('renders its slot when nothing throws', () => {
		const wrapper = mountBoundary()

		expect(wrapper.find('.child').text()).toBe('child content')
		expect(wrapper.find('.nc-empty-content-stub').exists()).toBe(false)
	})

	it('shows the fallback, not a blank page, when a child throws', async () => {
		state.shouldThrow = true
		const wrapper = mountBoundary()
		await wrapper.vm.$nextTick()

		expect(wrapper.find('.child').exists()).toBe(false)
		expect(wrapper.find('.nc-empty-content-stub__name').text()).toBe('Something went wrong')
		expect(wrapper.find('.nc-empty-content-stub__description').text()).toContain('Retry')
		expect(wrapper.find('button').text()).toBe('Retry')
	})

	it('logs the caught error to console.error', async () => {
		state.shouldThrow = true
		mountBoundary()

		const call = consoleError.mock.calls.find(args => String(args[0]).includes('ErrorBoundary caught error'))
		expect(call).toBeDefined()
		expect(call[1]).toBeInstanceOf(Error)
		expect(call[1].message).toBe('child render failed')
	})

	it('re-mounts the child tree when Retry is clicked', async () => {
		state.shouldThrow = true
		const wrapper = mountBoundary()
		await wrapper.vm.$nextTick()
		const mountsBefore = state.mounts

		state.shouldThrow = false
		await wrapper.find('button').trigger('click')

		expect(wrapper.find('.nc-empty-content-stub').exists()).toBe(false)
		expect(wrapper.find('.child').text()).toBe('child content')
		expect(state.mounts).toBe(mountsBefore + 1)
	})

	it('shows the fallback again when the retried child throws again', async () => {
		state.shouldThrow = true
		const wrapper = mountBoundary()
		await wrapper.vm.$nextTick()

		await wrapper.find('button').trigger('click')
		await wrapper.vm.$nextTick()

		expect(wrapper.find('.child').exists()).toBe(false)
		expect(wrapper.find('.nc-empty-content-stub__name').text()).toBe('Something went wrong')
	})
})
