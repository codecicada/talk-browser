/**
 * `mount` from @vue/test-utils, plus destruction of every mounted component
 * after each test, so no instance (with its observers, timers or pending
 * promises) outlives the test that created it.
 */
import { afterEach } from 'vitest'
import { mount as vtuMount } from '@vue/test-utils'

const mounted = []

afterEach(() => {
	for (const wrapper of mounted.splice(0)) {
		wrapper.destroy()
	}
})

/**
 * Mount a component and register it for destruction after the test.
 *
 * @param {object} component Vue component to mount
 * @param {object} [options] mounting options for @vue/test-utils
 * @return {object} the test-utils wrapper
 */
export function mount(component, options) {
	const wrapper = vtuMount(component, options)
	mounted.push(wrapper)
	return wrapper
}
