// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { fetchSharedItems, fetchMessages } from '../../src/api/talk.js'
import { useSharedItems } from '../../src/composables/useSharedItems.js'

vi.mock('../../src/api/talk.js', async (importOriginal) => {
	const actual = await importOriginal()
	return {
		...actual,
		fetchSharedItems: vi.fn(),
		fetchMessages: vi.fn(),
	}
})

/** A promise whose resolution the test controls. */
function deferred() {
	let resolve, reject
	const promise = new Promise((_resolve, _reject) => {
		resolve = _resolve
		reject = _reject
	})
	return { promise, resolve, reject }
}

/**
 * Mimic axios: reject with ERR_CANCELED once the signal aborts.
 * @param {AbortSignal} signal - the request signal
 */
function abortable(signal) {
	return new Promise((resolve, reject) => {
		signal?.addEventListener('abort', () => {
			const err = new Error('canceled')
			err.name = 'CanceledError'
			err.code = 'ERR_CANCELED'
			reject(err)
		})
	})
}

const flush = () => new Promise(resolve => setTimeout(resolve, 0))

function message(id, text) {
	return {
		id,
		message: text,
		messageType: 'comment',
		systemMessage: '',
		timestamp: 1700000000 + id,
		actorDisplayName: 'Alice',
	}
}

function page(id, { done = false } = {}) {
	return {
		messages: [message(id, `see https://example.com/${id}`)],
		lastKnownMessageId: id,
		done,
	}
}

describe('useSharedItems', () => {
	beforeEach(() => {
		vi.mocked(fetchSharedItems).mockReset()
		vi.mocked(fetchMessages).mockReset()
	})

	describe('link scan', () => {
		it('stops at 3 pages and scanMore continues from the cursor', async () => {
			let next = 100
			vi.mocked(fetchMessages).mockImplementation(async () => page(next--))
			const store = useSharedItems(ref('A'), 'links')

			await store.load()

			expect(fetchMessages).toHaveBeenCalledTimes(3)
			expect(vi.mocked(fetchMessages).mock.calls.map(c => c[1])).toEqual([null, 100, 99])
			expect(store.items.value).toHaveLength(3)
			expect(store.hasMore.value).toBe(true)
			expect(store.loaded.value).toBe(true)

			await store.scanMore()

			expect(fetchMessages).toHaveBeenCalledTimes(6)
			expect(vi.mocked(fetchMessages).mock.calls[3][1]).toBe(98)
			expect(store.items.value).toHaveLength(6)
		})

		it('reset() during a scan leaves loading and loaded false (race 2)', async () => {
			vi.mocked(fetchMessages).mockImplementation((token, cursor, limit, signal) => abortable(signal))
			const store = useSharedItems(ref('A'), 'links')

			const pending = store.load()
			await flush()
			expect(store.loading.value).toBe(true)

			store.reset()
			await pending
			await flush()

			expect(store.loading.value).toBe(false)
			expect(store.loaded.value).toBe(false)
		})

		it('a scan page resolving after reset() is dropped', async () => {
			const first = deferred()
			vi.mocked(fetchMessages).mockReturnValueOnce(first.promise)
			const store = useSharedItems(ref('A'), 'links')

			const pending = store.load()
			store.reset()
			first.resolve(page(100, { done: true }))
			await pending

			expect(store.items.value).toEqual([])
			expect(store.loaded.value).toBe(false)
			expect(fetchMessages).toHaveBeenCalledTimes(1)
		})
	})

	describe('shared items', () => {
		it('a result resolving after reset() is dropped (race 1)', async () => {
			const tokenRef = ref('A')
			const stale = deferred()
			vi.mocked(fetchSharedItems).mockReturnValueOnce(stale.promise)
			const store = useSharedItems(tokenRef, 'file')

			const pending = store.load()
			tokenRef.value = 'B'
			store.reset()
			stale.resolve({ items: [{ id: 1, conversation: 'A' }], lastKnownMessageId: null })
			await pending

			expect(store.items.value).toEqual([])
			expect(store.loaded.value).toBe(false)
			expect(store.loading.value).toBe(false)

			vi.mocked(fetchSharedItems).mockResolvedValueOnce({ items: [{ id: 2, conversation: 'B' }], lastKnownMessageId: null })
			await store.load()

			expect(fetchSharedItems).toHaveBeenCalledTimes(2)
			expect(vi.mocked(fetchSharedItems).mock.calls[1][0]).toBe('B')
			expect(store.items.value).toEqual([{ id: 2, conversation: 'B' }])
		})

		it('a loadMore result resolving after a token change is dropped', async () => {
			const tokenRef = ref('A')
			vi.mocked(fetchSharedItems).mockResolvedValueOnce({ items: [{ id: 50 }], lastKnownMessageId: 50 })
			const store = useSharedItems(tokenRef, 'media')
			await store.load()
			expect(store.hasMore.value).toBe(true)

			const stale = deferred()
			vi.mocked(fetchSharedItems).mockReturnValueOnce(stale.promise)
			const pending = store.loadMore()
			tokenRef.value = 'B'
			store.reset()
			stale.resolve({ items: [{ id: 49 }], lastKnownMessageId: 49 })
			await pending

			expect(store.items.value).toEqual([])
			expect(store.hasMore.value).toBe(false)
			expect(store.loadingMore.value).toBe(false)
		})

		it('reset() aborts the signal passed to fetchSharedItems', async () => {
			vi.mocked(fetchSharedItems).mockImplementation((token, type, cursor, limit, signal) => abortable(signal))
			const store = useSharedItems(ref('A'), 'file')

			const pending = store.load()
			const signal = vi.mocked(fetchSharedItems).mock.calls[0][4]
			expect(signal).toBeInstanceOf(AbortSignal)
			expect(signal.aborted).toBe(false)

			store.reset()
			await pending

			expect(signal.aborted).toBe(true)
			expect(store.loaded.value).toBe(false)
			expect(store.error.value).toBe(null)
		})

		it('an empty first load sets loaded and does not fetch again', async () => {
			vi.mocked(fetchSharedItems).mockResolvedValue({ items: [], lastKnownMessageId: null })
			const store = useSharedItems(ref('A'), 'audio')

			await store.load()
			await store.load()

			expect(store.loaded.value).toBe(true)
			expect(store.items.value).toEqual([])
			expect(fetchSharedItems).toHaveBeenCalledTimes(1)
		})

		it('puts an OCS error message into error', async () => {
			const err = new Error('Request failed with status code 403')
			err.response = { data: { ocs: { meta: { message: 'You are not allowed' } } } }
			vi.mocked(fetchSharedItems).mockRejectedValueOnce(err)
			vi.spyOn(console, 'warn').mockImplementation(() => {})
			const store = useSharedItems(ref('A'), 'file')

			await store.load()

			expect(store.error.value).toBe('You are not allowed')
			expect(store.loaded.value).toBe(false)
			expect(store.loading.value).toBe(false)
		})
	})

	describe('retry after an error', () => {
		beforeEach(() => {
			vi.spyOn(console, 'warn').mockImplementation(() => {})
		})

		it('load() fetches again after a failed first load', async () => {
			vi.mocked(fetchSharedItems)
				.mockRejectedValueOnce(new Error('Network Error'))
				.mockResolvedValueOnce({ items: [{ id: 1 }], lastKnownMessageId: null })
			const store = useSharedItems(ref('A'), 'file')

			await store.load()
			expect(store.error.value).toBe('Network Error')

			await store.load()

			expect(fetchSharedItems).toHaveBeenCalledTimes(2)
			expect(store.error.value).toBe(null)
			expect(store.items.value).toEqual([{ id: 1 }])
			expect(store.loaded.value).toBe(true)
		})

		it('retry() after a failed first load fetches again', async () => {
			vi.mocked(fetchSharedItems)
				.mockRejectedValueOnce(new Error('Network Error'))
				.mockResolvedValueOnce({ items: [{ id: 1 }], lastKnownMessageId: null })
			const store = useSharedItems(ref('A'), 'file')

			await store.load()
			await store.retry()

			expect(fetchSharedItems).toHaveBeenCalledTimes(2)
			expect(store.error.value).toBe(null)
			expect(store.items.value).toEqual([{ id: 1 }])
		})

		it('a second retry() while the first is running fetches nothing more', async () => {
			vi.mocked(fetchSharedItems)
				.mockResolvedValueOnce({ items: [{ id: 50 }], lastKnownMessageId: 50 })
				.mockRejectedValueOnce(new Error('Network Error'))
				.mockResolvedValueOnce({ items: [{ id: 49 }], lastKnownMessageId: null })
			const store = useSharedItems(ref('A'), 'media')
			await store.load()
			await store.loadMore()

			const first = store.retry()
			await store.retry()
			await first

			expect(fetchSharedItems).toHaveBeenCalledTimes(3)
			expect(store.items.value).toEqual([{ id: 50 }, { id: 49 }])
		})

		it('retry() after a failed loadMore fetches the same page', async () => {
			vi.mocked(fetchSharedItems)
				.mockResolvedValueOnce({ items: [{ id: 50 }], lastKnownMessageId: 50 })
				.mockRejectedValueOnce(new Error('Network Error'))
				.mockResolvedValueOnce({ items: [{ id: 49 }], lastKnownMessageId: null })
			const store = useSharedItems(ref('A'), 'media')
			await store.load()

			await store.loadMore()
			expect(store.error.value).toBe('Network Error')
			expect(store.hasMore.value).toBe(true)

			await store.retry()

			expect(fetchSharedItems).toHaveBeenCalledTimes(3)
			expect(vi.mocked(fetchSharedItems).mock.calls[2][2]).toBe(50)
			expect(store.error.value).toBe(null)
			expect(store.items.value).toEqual([{ id: 50 }, { id: 49 }])
			expect(store.hasMore.value).toBe(false)
		})

		it('a failed scanMore() restores hasMore and retry() continues from the same cursor', async () => {
			let next = 100
			vi.mocked(fetchMessages).mockImplementation(async () => page(next--))
			const store = useSharedItems(ref('A'), 'links')
			await store.load()
			expect(store.hasMore.value).toBe(true)

			vi.mocked(fetchMessages).mockRejectedValueOnce(new Error('Network Error'))
			await store.scanMore()

			expect(store.error.value).toBe('Network Error')
			expect(store.hasMore.value).toBe(true)
			expect(vi.mocked(fetchMessages).mock.calls[3][1]).toBe(98)

			await store.retry()

			expect(store.error.value).toBe(null)
			expect(vi.mocked(fetchMessages).mock.calls[4][1]).toBe(98)
			expect(store.items.value).toHaveLength(6)
		})
	})
})
