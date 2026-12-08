/**
 * The emptiness rule for a conversation's share overview.
 *
 * The overview (`/share/overview`) is keyed by objectType. A type has items
 * when its entry is a non-empty array, or a non-empty object keyed by
 * message ID. The tab bar, the overview panel and the empty conversation
 * filter all use this one rule.
 */

import { TABS } from '../constants.js'

/**
 * Tab object types the overview reports: every tab except Overview (no
 * objectType) and Links (found by scanning messages, not by the overview).
 */
export const OVERVIEW_TYPES = TABS
	.map(tab => tab.objectType)
	.filter(type => type && type !== 'links')

/**
 * Whether the overview has at least one item of a type.
 * @param {object|null|undefined} overview - overview keyed by objectType
 * @param {string} objectType - e.g. 'audio'
 * @return {boolean}
 */
export function overviewHasItems(overview, objectType) {
	const entry = overview?.[objectType]
	if (!entry) return false
	return Array.isArray(entry) ? entry.length > 0 : Object.keys(entry).length > 0
}

/**
 * Whether the overview has an item of any type a tab shows.
 * @param {object|null|undefined} overview - overview keyed by objectType
 * @return {boolean}
 */
export function overviewHasAnyItems(overview) {
	return OVERVIEW_TYPES.some(type => overviewHasItems(overview, type))
}
