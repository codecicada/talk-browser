// Unit tests for ConcurrencyLimiter in src/utils/concurrency.js, which caps
// the OG metadata requests the Links tab sends at once.
import { describe, expect, it } from 'vitest'
import { ConcurrencyLimiter } from '../../src/utils/concurrency.js'

// Let queued promise callbacks run.
const flush = () => new Promise(resolve => setTimeout(resolve, 0))

// A task the test settles by hand, recording when it starts and how many
// tasks run alongside it.
function makeTasks(count) {
	const state = { running: 0, peak: 0, started: [] }
	const tasks = Array.from({ length: count }, (_, i) => {
		let settle
		const fn = () => new Promise((resolve, reject) => {
			state.running++
			state.peak = Math.max(state.peak, state.running)
			state.started.push(i)
			settle = { resolve, reject }
		}).finally(() => { state.running-- })
		return {
			fn,
			resolve: (value) => settle.resolve(value),
			reject: (err) => settle.reject(err),
		}
	})
	return { state, tasks }
}

describe('ConcurrencyLimiter', () => {
	it('never runs more than the limit at once', async () => {
		const limiter = new ConcurrencyLimiter(2)
		const { state, tasks } = makeTasks(5)
		const results = tasks.map(t => limiter.enqueue(t.fn))
		await flush()
		expect(state.started).toEqual([0, 1])

		for (const [i, task] of tasks.entries()) {
			await flush()
			task.resolve(i)
		}
		await expect(Promise.all(results)).resolves.toEqual([0, 1, 2, 3, 4])
		expect(state.peak).toBe(2)
	})

	it('starts tasks in FIFO order as slots free up', async () => {
		const limiter = new ConcurrencyLimiter(2)
		const { state, tasks } = makeTasks(4)
		tasks.forEach(t => limiter.enqueue(t.fn))
		await flush()
		tasks[1].resolve()
		await flush()
		expect(state.started).toEqual([0, 1, 2])
		tasks[0].resolve()
		await flush()
		expect(state.started).toEqual([0, 1, 2, 3])
	})

	it('frees the slot of a rejected task and passes the error on', async () => {
		const limiter = new ConcurrencyLimiter(2)
		const { state, tasks } = makeTasks(3)
		const results = tasks.map(t => limiter.enqueue(t.fn))
		await flush()
		const err = new Error('boom')
		tasks[0].reject(err)
		await expect(results[0]).rejects.toBe(err)
		await flush()
		expect(state.started).toEqual([0, 1, 2])
	})

	it('rejects with a synchronous throw and resolves plain return values', async () => {
		const limiter = new ConcurrencyLimiter(1)
		const err = new Error('sync')
		const thrown = limiter.enqueue(() => { throw err })
		const plain = limiter.enqueue(() => 42)
		await expect(thrown).rejects.toBe(err)
		await expect(plain).resolves.toBe(42)
	})

	it('clear() drops pending tasks but lets running ones finish', async () => {
		const limiter = new ConcurrencyLimiter(2)
		const { state, tasks } = makeTasks(4)
		const results = tasks.map(t => limiter.enqueue(t.fn))
		await flush()
		limiter.clear()
		tasks[0].resolve('first')
		tasks[1].resolve('second')
		await expect(results[0]).resolves.toBe('first')
		await expect(results[1]).resolves.toBe('second')
		await flush()
		expect(state.started).toEqual([0, 1])

		// The limiter stays usable after clear().
		await expect(limiter.enqueue(() => 'later')).resolves.toBe('later')
		expect(state.started).toEqual([0, 1])
	})
})
