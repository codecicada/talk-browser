// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from './mount.js'
import { fetchOgImage, fetchOgMeta } from '../../../src/api/talk.js'
import LinkList from '../../../src/components/LinkList.vue'

vi.mock('@nextcloud/vue', () => import('./stubs.js').then(m => m.ncVue))
vi.mock('@nextcloud/l10n', () => import('./stubs.js').then(m => m.l10n))
vi.mock('@nextcloud/router', () => ({
	generateUrl: (path) => `/nc/index.php${path}`,
	getRootUrl: () => '/nc',
}))
vi.mock('../../../src/api/talk.js', () => ({
	fetchOgMeta: vi.fn(),
	fetchOgImage: vi.fn(),
}))

/** Controllable IntersectionObserver: tests decide which rows are visible. */
class FakeIntersectionObserver {

	static instances = []

	constructor(callback) {
		this.callback = callback
		this.observed = new Set()
		FakeIntersectionObserver.instances.push(this)
	}

	observe(el) {
		this.observed.add(el)
	}

	unobserve(el) {
		this.observed.delete(el)
	}

	disconnect() {
		this.observed.clear()
	}

	/**
	 * Report the given elements as visible (or not) to the component.
	 *
	 * @param {Element[]} elements rows to report on
	 * @param {boolean} [isIntersecting] whether they are visible
	 */
	intersect(elements, isIntersecting = true) {
		this.callback(elements.map(target => ({ target, isIntersecting })))
	}

}

function link(id, overrides = {}) {
	return {
		id,
		url: `https://example.com/page-${id}`,
		title: `https://example.com/page-${id}`,
		count: 1,
		actorDisplayName: 'Alice',
		timestamp: 1700000000 + id,
		conversationToken: 'abc123',
		messageId: 4200 + id,
		...overrides,
	}
}

/** A promise plus the functions that settle it, so tests choose when. */
function deferred() {
	const settle = {}
	const promise = new Promise((resolve, reject) => {
		settle.resolve = resolve
		settle.reject = reject
	})
	return { promise, ...settle }
}

/** Let pending promise callbacks and Vue updates run. */
const flush = () => new Promise(resolve => setTimeout(resolve, 0))

function row(wrapper, id) {
	return wrapper.find(`li[data-id="${id}"]`)
}

describe('LinkList', () => {
	let revokeObjectURL

	beforeEach(() => {
		FakeIntersectionObserver.instances = []
		vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver)
		revokeObjectURL = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
		fetchOgMeta.mockReset()
		fetchOgImage.mockReset()
		fetchOgMeta.mockImplementation(url => Promise.resolve({ title: `OG ${url}`, description: 'An OG description' }))
		fetchOgImage.mockImplementation(() => Promise.reject(new Error('no image')))
	})

	afterEach(() => {
		revokeObjectURL.mockRestore()
		vi.unstubAllGlobals()
	})

	describe('lazy OG metadata', () => {
		it('fetches nothing before a row becomes visible', async () => {
			mount(LinkList, { propsData: { items: [link(1), link(2), link(3)] } })
			await flush()

			expect(fetchOgMeta).not.toHaveBeenCalled()
		})

		it('fetches OG metadata only for the rows that intersect', async () => {
			const wrapper = mount(LinkList, { propsData: { items: [link(1), link(2), link(3)] } })
			await flush()
			const observer = FakeIntersectionObserver.instances[0]

			observer.intersect([row(wrapper, 2).element])
			observer.intersect([row(wrapper, 3).element], false)
			await flush()

			expect(fetchOgMeta).toHaveBeenCalledTimes(1)
			expect(fetchOgMeta).toHaveBeenCalledWith('https://example.com/page-2')
			expect(row(wrapper, 2).find('.link-list__title').text()).toContain('OG https://example.com/page-2')
			expect(row(wrapper, 2).find('.link-list__description').text()).toBe('An OG description')
			expect(row(wrapper, 1).find('.link-list__title').text()).toBe('https://example.com/page-1')
		})

		it('does not fetch a row twice', async () => {
			const wrapper = mount(LinkList, { propsData: { items: [link(1)] } })
			await flush()
			const observer = FakeIntersectionObserver.instances[0]

			observer.intersect([row(wrapper, 1).element])
			await flush()
			observer.intersect([row(wrapper, 1).element])
			await flush()

			expect(fetchOgMeta).toHaveBeenCalledTimes(1)
		})

		it('does not fetch a row twice while its first fetch is pending', async () => {
			const pending = deferred()
			fetchOgMeta.mockImplementation(() => pending.promise)
			const wrapper = mount(LinkList, { propsData: { items: [link(1)] } })
			await flush()
			const observer = FakeIntersectionObserver.instances[0]

			observer.intersect([row(wrapper, 1).element])
			await flush()
			// A link-scan page arrives while the first fetch is in flight.
			await wrapper.setProps({ items: [link(1), link(2)] })
			await flush()
			observer.intersect([row(wrapper, 1).element])
			await flush()

			expect(fetchOgMeta).toHaveBeenCalledTimes(1)
		})

		it('re-observes only rows with no OG metadata stored or pending', async () => {
			const pending = deferred()
			fetchOgMeta.mockImplementation(url => url.endsWith('-2')
				? pending.promise
				: Promise.resolve({ title: 'Fetched', description: null }))
			const wrapper = mount(LinkList, { propsData: { items: [link(1), link(2), link(3)] } })
			await flush()
			const observer = FakeIntersectionObserver.instances[0]

			observer.intersect([row(wrapper, 1).element, row(wrapper, 2).element])
			await flush()
			await wrapper.setProps({ items: [link(1), link(2), link(3), link(4)] })
			await flush()

			expect([...observer.observed].map(el => el.dataset.id).sort()).toEqual(['3', '4'])
		})
	})

	describe('OG image blob URLs', () => {
		beforeEach(() => {
			fetchOgImage.mockImplementation(url => Promise.resolve(`blob:${url}`))
		})

		it('shows the fetched blob URL as the thumbnail', async () => {
			const wrapper = mount(LinkList, { propsData: { items: [link(1)] } })
			await flush()

			expect(row(wrapper, 1).find('img.link-list__og-thumb').attributes('src'))
				.toBe('blob:https://example.com/page-1')
		})

		it('revokes the blob URL when a row leaves the list', async () => {
			const wrapper = mount(LinkList, { propsData: { items: [link(1), link(2)] } })
			await flush()

			await wrapper.setProps({ items: [link(2)] })
			await flush()

			expect(row(wrapper, 1).exists()).toBe(false)
			expect(revokeObjectURL).toHaveBeenCalledTimes(1)
			expect(revokeObjectURL).toHaveBeenCalledWith('blob:https://example.com/page-1')
		})

		it('revokes every blob URL when the list is destroyed', async () => {
			const wrapper = mount(LinkList, { propsData: { items: [link(1), link(2)] } })
			await flush()

			wrapper.destroy()

			expect(revokeObjectURL.mock.calls.map(args => args[0]).sort()).toEqual([
				'blob:https://example.com/page-1',
				'blob:https://example.com/page-2',
			])
		})

		describe('while an image fetch is pending', () => {
			let images

			beforeEach(() => {
				images = {}
				fetchOgImage.mockImplementation(url => {
					images[url] = deferred()
					return images[url].promise
				})
			})

			it('does not start a second image fetch for a row whose first fetch is pending', async () => {
				const wrapper = mount(LinkList, { propsData: { items: [link(1)] } })
				await flush()

				await wrapper.setProps({ items: [link(1), link(2)] })
				await flush()

				expect(fetchOgImage.mock.calls.map(args => args[0])).toEqual([
					'https://example.com/page-1',
					'https://example.com/page-2',
				])
			})

			it('revokes a blob URL that resolves after its row left the list', async () => {
				const wrapper = mount(LinkList, { propsData: { items: [link(1), link(2)] } })
				await flush()

				await wrapper.setProps({ items: [link(2)] })
				await flush()
				images['https://example.com/page-1'].resolve('blob:late-1')
				await flush()

				expect(revokeObjectURL).toHaveBeenCalledWith('blob:late-1')
				expect(wrapper.vm.ogBlobUrls[1]).toBeUndefined()
			})

			it('retries an image whose fetch failed after its row left the list', async () => {
				const wrapper = mount(LinkList, { propsData: { items: [link(1), link(2)] } })
				await flush()

				await wrapper.setProps({ items: [link(2)] })
				await flush()
				images['https://example.com/page-1'].reject(new Error('network'))
				await flush()
				await wrapper.setProps({ items: [link(1), link(2)] })
				await flush()

				expect(fetchOgImage.mock.calls.filter(args => args[0] === 'https://example.com/page-1')).toHaveLength(2)
			})

			it('revokes a blob URL that resolves after the list is destroyed', async () => {
				const wrapper = mount(LinkList, { propsData: { items: [link(1)] } })
				await flush()

				wrapper.destroy()
				images['https://example.com/page-1'].resolve('blob:late-1')
				await flush()

				expect(revokeObjectURL).toHaveBeenCalledWith('blob:late-1')
			})
		})
	})

	describe('Go to message', () => {
		it('links to the Talk conversation at the message', async () => {
			const wrapper = mount(LinkList, {
				propsData: { items: [link(1, { conversationToken: 'k7x2m9qa', messageId: 987 })] },
			})
			const goto = row(wrapper, 1).find('a.link-list__goto')

			expect(goto.text()).toBe('Go to message')
			expect(goto.attributes('href')).toBe('/nc/index.php/call/k7x2m9qa#message_987')
			expect(goto.attributes('target')).toBe('_blank')
			expect(goto.attributes('rel')).toBe('noopener noreferrer')
		})
	})

	describe('URL safety', () => {
		it('links the title and the external icon to a safe URL', () => {
			const wrapper = mount(LinkList, { propsData: { items: [link(1)] } })

			expect(row(wrapper, 1).find('a.link-list__title').attributes('href')).toBe('https://example.com/page-1')
			expect(row(wrapper, 1).find('a.link-list__open-icon-link').attributes('href')).toBe('https://example.com/page-1')
		})

		it.each([
			'javascript:alert(1)',
			'data:text/html,<script>alert(1)</script>',
			'not a url',
		])('does not render %s as a link target', (url) => {
			const wrapper = mount(LinkList, { propsData: { items: [link(1, { url, title: url })] } })

			expect(row(wrapper, 1).find('a.link-list__title').attributes('href')).toBe('#')
			expect(row(wrapper, 1).find('a.link-list__open-icon-link').attributes('href')).toBe('#')
		})
	})
})

describe('LinkList empty state', () => {
	it('shows its own French empty title', async () => {
		const { useTranslations } = await import('./stubs.js')
		const { default: fr } = await import('../../../l10n/fr.json')
		vi.stubGlobal('IntersectionObserver', function() {
			return { observe() {}, unobserve() {}, disconnect() {} }
		})
		useTranslations(fr.translations)
		try {
			const title = mount(LinkList, { propsData: { items: [] } }).find('.nc-empty-content-stub__name')

			expect(title.text()).toBe('Aucun lien trouvé pour l\'instant')
		} finally {
			useTranslations()
			vi.unstubAllGlobals()
		}
	})
})
