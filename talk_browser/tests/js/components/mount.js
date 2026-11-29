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

export function mount(component, options) {
	const wrapper = vtuMount(component, options)
	mounted.push(wrapper)
	return wrapper
}
