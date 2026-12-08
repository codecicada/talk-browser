// Unit tests for src/utils/overview.js, the rule for "this conversation has
// nothing of a type", shared by the tab bar, the overview panel and the
// empty conversation filter.
import { describe, expect, it } from 'vitest'
import {
	OVERVIEW_TYPES,
	overviewHasAnyItems,
	overviewHasItems,
} from '../../src/utils/overview.js'

describe('OVERVIEW_TYPES', () => {
	it('lists the tab types the overview reports, without overview or links', () => {
		expect(OVERVIEW_TYPES).toEqual(['media', 'file', 'audio', 'voice', 'location', 'other'])
	})
})

describe('overviewHasItems', () => {
	it('is false for a missing key', () => {
		expect(overviewHasItems({ file: [{ id: 1 }] }, 'audio')).toBe(false)
	})

	it('is false for an empty array', () => {
		expect(overviewHasItems({ audio: [] }, 'audio')).toBe(false)
	})

	it('is true for a non-empty array', () => {
		expect(overviewHasItems({ audio: [{ id: 1 }] }, 'audio')).toBe(true)
	})

	it('is true for a non-empty object keyed by message id', () => {
		expect(overviewHasItems({ audio: { 12: { id: 12 } } }, 'audio')).toBe(true)
	})

	it('is false for a null or undefined overview', () => {
		expect(overviewHasItems(null, 'audio')).toBe(false)
		expect(overviewHasItems(undefined, 'audio')).toBe(false)
	})
})

describe('overviewHasAnyItems', () => {
	it('is true when any tab type has items', () => {
		expect(overviewHasAnyItems({ media: [], location: [{ id: 3 }] })).toBe(true)
	})

	it('is false when every tab type is empty', () => {
		expect(overviewHasAnyItems({ media: [], file: [] })).toBe(false)
	})

	it('ignores types no tab shows', () => {
		expect(overviewHasAnyItems({ poll: [{ id: 1 }], deckcard: [{ id: 2 }] })).toBe(false)
	})

	it('is false for a null overview', () => {
		expect(overviewHasAnyItems(null)).toBe(false)
	})
})
