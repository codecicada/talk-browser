// Unit tests for sortItems in src/utils/sort.js, which orders every list tab.
import { describe, expect, it } from 'vitest'
import { sortItems } from '../../src/utils/sort.js'

const ids = (items) => items.map(item => item.id)

const items = [
	{ id: 'a', name: 'banana', timestamp: 20, count: 1, messageParameters: { file: { size: 300 } } },
	{ id: 'b', name: 'Apple', timestamp: 30, count: 3, messageParameters: { file: { size: 100 } } },
	{ id: 'c', name: 'cherry', timestamp: 10, count: 2, messageParameters: { file: { size: 200 } } },
]
const getName = (item) => item.name

describe('sortItems', () => {
	it.each([
		['date-asc', ['c', 'a', 'b']],
		['date-desc', ['b', 'a', 'c']],
		['name-asc', ['b', 'a', 'c']],
		['name-desc', ['c', 'a', 'b']],
		['size-asc', ['b', 'c', 'a']],
		['size-desc', ['a', 'c', 'b']],
		['count-asc', ['a', 'c', 'b']],
		['count-desc', ['b', 'c', 'a']],
	])('sorts by %s', (sort, expected) => {
		expect(ids(sortItems(items, sort, getName))).toEqual(expected)
	})

	it('sorts names case-insensitively', () => {
		const mixed = [{ id: 'x', name: 'b' }, { id: 'y', name: 'A' }, { id: 'z', name: 'C' }]
		expect(ids(sortItems(mixed, 'name-asc', getName))).toEqual(['y', 'x', 'z'])
	})

	it('treats a direction other than asc as descending', () => {
		expect(ids(sortItems(items, 'date', getName))).toEqual(['b', 'a', 'c'])
	})

	it.each([
		['date', { timestamp: 5 }],
		['size', { messageParameters: { file: { size: 5 } } }],
		['count', { count: 5 }],
	])('counts a missing %s field as 0', (key, present) => {
		// Missing fields on both sides of a comparison.
		const list = [{ id: 'm1' }, { id: 'present', ...present }, { id: 'm2' }]
		expect(ids(sortItems(list, `${key}-asc`))).toEqual(['m1', 'm2', 'present'])
		expect(ids(sortItems(list, `${key}-desc`))).toEqual(['present', 'm1', 'm2'])
	})

	it('counts a size as 0 when messageParameters or file is missing', () => {
		const list = [
			{ id: 'sized', messageParameters: { file: { size: 1 } } },
			{ id: 'noFile', messageParameters: {} },
			{ id: 'noParams' },
		]
		expect(ids(sortItems(list, 'size-desc'))).toEqual(['sized', 'noFile', 'noParams'])
	})

	it('keeps the input order for name sorts without getName', () => {
		expect(ids(sortItems(items, 'name-asc'))).toEqual(['a', 'b', 'c'])
	})

	it('keeps the input order for equal keys', () => {
		const ties = [{ id: 'p', count: 1 }, { id: 'q', count: 1 }, { id: 'r', count: 1 }]
		expect(ids(sortItems(ties, 'count-desc'))).toEqual(['p', 'q', 'r'])
	})

	it('keeps the input order for an unknown key', () => {
		expect(ids(sortItems(items, 'unknown-asc', getName))).toEqual(['a', 'b', 'c'])
	})

	it('does not mutate the input array', () => {
		const input = [...items]
		const result = sortItems(input, 'date-asc', getName)
		expect(ids(input)).toEqual(['a', 'b', 'c'])
		expect(result).not.toBe(input)
	})

	it.each([null, undefined, ''])('returns the input as-is for sort %j', (sort) => {
		expect(sortItems(items, sort, getName)).toBe(items)
	})

	it('returns an empty input as-is', () => {
		const empty = []
		expect(sortItems(empty, 'date-desc', getName)).toBe(empty)
	})
})
