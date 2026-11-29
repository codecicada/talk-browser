// @vitest-environment happy-dom
import { describe, it, expect, vi, afterEach } from 'vitest'
import Vue from 'vue'
import { register, unregister } from '@nextcloud/l10n'
import useListBehavior from '../../src/composables/useListBehavior.js'

Vue.config.productionTip = false
Vue.config.devtools = false

const ITEMS = [
	{ id: 1, name: 'Report.pdf', author: 'Alice', timestamp: 300 },
	{ id: 2, name: 'Notes.txt', author: 'Bob', timestamp: 200 },
	{ id: 3, name: 'Budget.xlsx', author: 'Carol', timestamp: 100 },
]

const mounted = []

function mountList(propsData = {}, options = {}) {
	const vm = new Vue({
		mixins: [useListBehavior],
		propsData: { items: ITEMS, ...propsData },
		computed: {
			listBehaviorOptions() {
				return {
					getItemName: item => item.name,
					getSearchFields: item => [item.name, item.author],
					emptyTitle: 'No files yet',
					emptyAction: 'Share a file in this conversation to see it here',
					...options,
				}
			},
		},
		render(h) {
			return h('ul', this.filtered.map(item => h('li', { attrs: { 'data-id': String(item.id) } }, item.name)))
		},
	}).$mount()
	document.body.appendChild(vm.$el)
	mounted.push(vm)
	return vm
}

afterEach(() => {
	while (mounted.length) {
		const vm = mounted.pop()
		vm.$el.remove()
		vm.$destroy()
	}
})

describe('useListBehavior', () => {
	describe('filtered', () => {
		it('matches the search across every getSearchFields entry', () => {
			const byAuthor = mountList({ search: 'bob' })
			expect(byAuthor.filtered.map(i => i.id)).toEqual([2])

			const byName = mountList({ search: 'BUDGET' })
			expect(byName.filtered.map(i => i.id)).toEqual([3])
		})

		it('ignores missing fields', () => {
			const vm = mountList({ search: 'alice' }, { getSearchFields: item => [null, item.author] })
			expect(vm.filtered.map(i => i.id)).toEqual([1])
		})

		it('returns every item when the search is empty', () => {
			const vm = mountList()
			expect(vm.filtered).toHaveLength(3)
		})
	})

	describe('empty state', () => {
		it('shows the emptyTitle option and the action when there is no search', () => {
			const vm = mountList({ items: [] })
			expect(vm.emptyTitle).toBe('No files yet')
			expect(vm.emptyDescription).toBe('Share a file in this conversation to see it here')
		})

		it('quotes the search term when nothing matches', () => {
			const vm = mountList({ search: 'zzz' })
			expect(vm.filtered).toEqual([])
			expect(vm.emptyTitle).toBe('No results for "zzz"')
			expect(vm.emptyDescription).toBe('Try a different search term')
		})

		it('falls back to a translated "No items yet" without an emptyTitle', () => {
			register('talk_browser', { 'No items yet': 'Aucun élément pour l\'instant' })
			try {
				const vm = mountList({ items: [] }, { emptyTitle: undefined, emptyAction: undefined })
				expect(vm.emptyTitle).toBe('Aucun élément pour l\'instant')
				expect(vm.emptyDescription).toBe('')
			} finally {
				unregister('talk_browser')
			}
		})
	})

	describe('scrollToItem', () => {
		it('builds the selector from the parsed integer only, touching no element', () => {
			const vm = mountList({ items: [{ id: 2, name: 'Notes.txt' }, { id: 3, name: 'Budget.xlsx' }] })
			const trap = document.createElement('li')
			trap.setAttribute('data-id', '1"]<x')
			vm.$el.appendChild(trap)
			const query = vi.spyOn(vm.$el, 'querySelector')

			expect(() => vm.scrollToItem('1"]<x')).not.toThrow()

			expect(query).toHaveBeenCalledTimes(1)
			expect(query).toHaveBeenCalledWith('[data-id="1"]')
			for (const el of vm.$el.querySelectorAll('li')) {
				expect(el.classList.contains('item--highlight')).toBe(false)
			}
		})

		it('does not query at all for a non-numeric id', () => {
			const vm = mountList()
			const query = vi.spyOn(vm.$el, 'querySelector')

			vm.scrollToItem('<x')

			expect(query).not.toHaveBeenCalled()
		})

		it('highlights the matching item', () => {
			vi.useFakeTimers()
			try {
				const vm = mountList({}, { highlightClass: 'file--highlight' })
				const el = vm.$el.querySelector('[data-id="2"]')
				el.scrollIntoView = vi.fn()

				vm.scrollToItem(2)

				expect(el.scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'center' })
				expect(el.classList.contains('file--highlight')).toBe(true)
				vi.advanceTimersByTime(2000)
				expect(el.classList.contains('file--highlight')).toBe(false)
			} finally {
				vi.useRealTimers()
			}
		})
	})
})
