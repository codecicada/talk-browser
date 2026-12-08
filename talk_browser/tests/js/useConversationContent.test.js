// @vitest-environment happy-dom
// Unit tests for src/composables/useConversationContent.js, which probes each
// conversation's share overview to tell whether it has anything shared.
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchShareOverview } from '../../src/api/talk.js'
import { useConversationContent } from '../../src/composables/useConversationContent.js'

vi.mock('../../src/api/talk.js', async (importOriginal) => {
	const actual = await importOriginal()
	return {
		...actual,
		fetchShareOverview: vi.fn(),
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

const flush = () => new Promise(resolve => setTimeout(resolve, 0))

describe('useConversationContent', () => {
	let overviews

	beforeEach(() => {
		overviews = {}
		vi.mocked(fetchShareOverview).mockReset().mockImplementation((token) => {
			overviews[token] = deferred()
			return overviews[token].promise
		})
	})

	it('stores whether each probed conversation has anything shared', async () => {
		const { contentByToken, check } = useConversationContent()

		check(['A', 'B'])
		await flush()
		overviews.A.resolve({ file: [{ id: 1 }] })
		overviews.B.resolve({ file: [], poll: [{ id: 2 }] })
		await flush()

		expect(contentByToken.value).toEqual({ A: true, B: false })
		expect(fetchShareOverview).toHaveBeenCalledWith('A', 1, expect.any(AbortSignal))
	})

	it('does not probe a token that is known or already pending', async () => {
		const { check, record } = useConversationContent()
		record('A', { file: [{ id: 1 }] })

		check(['A', 'B'])
		check(['B'])
		await flush()

		expect(fetchShareOverview).toHaveBeenCalledTimes(1)
		expect(fetchShareOverview).toHaveBeenCalledWith('B', 1, expect.any(AbortSignal))
	})

	it('runs at most four probes at once', async () => {
		const { check } = useConversationContent()

		check(['A', 'B', 'C', 'D', 'E', 'F'])
		await flush()
		expect(fetchShareOverview).toHaveBeenCalledTimes(4)

		overviews.A.resolve({})
		await flush()
		expect(fetchShareOverview).toHaveBeenCalledTimes(5)
	})

	it('leaves a conversation unknown when its probe fails', async () => {
		const { contentByToken, check } = useConversationContent()

		check(['A'])
		await flush()
		overviews.A.reject(new Error('Network Error'))
		await flush()

		expect(contentByToken.value).toEqual({})
	})

	it('cancel aborts pending probes, drops their results and starts no queued probe', async () => {
		const { contentByToken, check, cancel } = useConversationContent()

		check(['A', 'B', 'C', 'D', 'E'])
		await flush()
		const signal = vi.mocked(fetchShareOverview).mock.calls[0][2]

		cancel()
		overviews.A.resolve({ file: [{ id: 1 }] })
		await flush()

		expect(signal.aborted).toBe(true)
		expect(contentByToken.value).toEqual({})
		expect(fetchShareOverview).toHaveBeenCalledTimes(4)
	})

	it('probes again after cancel', async () => {
		const { contentByToken, check, cancel } = useConversationContent()

		check(['A'])
		await flush()
		cancel()
		check(['A'])
		await flush()
		overviews.A.resolve({ media: [{ id: 1 }] })
		await flush()

		expect(fetchShareOverview).toHaveBeenCalledTimes(2)
		expect(contentByToken.value).toEqual({ A: true })
	})
})
