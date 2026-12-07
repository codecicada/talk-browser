/**
 * Shared test doubles for component tests.
 *
 * `@nextcloud/vue` is mocked with these render-function stubs so the library
 * (and its need for a running Nextcloud page) never loads. Each stub keeps
 * only what the tests rely on: slots, a few props and the events the
 * components listen to.
 *
 * Usage in a test file:
 *   vi.mock('@nextcloud/vue', () => import('./stubs.js').then(m => m.ncVue))
 *   vi.mock('@nextcloud/l10n', () => import('./stubs.js').then(m => m.l10n))
 */

const NcButton = {
	name: 'NcButton',
	props: { disabled: { type: Boolean, default: false } },
	render(h) {
		return h('button', {
			class: 'nc-button-stub',
			attrs: { disabled: this.disabled },
			on: { click: (e) => this.$emit('click', e) },
		}, [this.$slots.icon, this.$slots.default])
	},
}

const NcEmptyContent = {
	name: 'NcEmptyContent',
	props: { name: { type: String, default: '' }, description: { type: String, default: '' } },
	render(h) {
		return h('div', { class: 'nc-empty-content-stub' }, [
			this.$slots.icon,
			h('h2', { class: 'nc-empty-content-stub__name' }, this.name),
			h('p', { class: 'nc-empty-content-stub__description' }, this.description),
			this.$slots.action,
		])
	},
}

const NcLoadingIcon = {
	name: 'NcLoadingIcon',
	render(h) {
		return h('span', { class: 'nc-loading-icon-stub' })
	},
}

const NcCheckboxRadioSwitch = {
	name: 'NcCheckboxRadioSwitch',
	// Same checked/value contract as @nextcloud/vue 8: a radio is checked when
	// `checked` equals its `value`, and selecting it emits that value.
	props: {
		checked: { type: [Boolean, String], default: false },
		type: { type: String, default: 'checkbox' },
		value: { type: String, default: null },
		name: { type: String, default: null },
	},
	render(h) {
		const radio = this.type === 'radio'
		return h('label', { class: 'nc-checkbox-stub' }, [
			h('input', {
				attrs: { type: radio ? 'radio' : 'checkbox', name: this.name, value: this.value },
				domProps: { checked: radio ? this.checked === this.value : this.checked },
				on: { change: (e) => this.$emit('update:checked', radio ? this.value : e.target.checked) },
			}),
			this.$slots.default,
		])
	},
}

const NcTextField = {
	name: 'NcTextField',
	// Same v-model contract as @nextcloud/vue 8
	model: { prop: 'value', event: 'update:value' },
	props: { value: { type: String, default: '' }, label: { type: String, default: '' } },
	render(h) {
		return h('input', {
			class: 'nc-text-field-stub',
			attrs: { 'aria-label': this.label },
			domProps: { value: this.value },
			on: { input: (e) => this.$emit('update:value', e.target.value) },
		})
	},
}

const NcAvatar = {
	name: 'NcAvatar',
	props: {
		user: { type: String, default: undefined },
		url: { type: String, default: undefined },
		displayName: { type: String, default: undefined },
	},
	render(h) {
		return h('span', { class: 'nc-avatar-stub' })
	},
}

const NcModal = {
	name: 'NcModal',
	props: { name: { type: String, default: '' } },
	render(h) {
		return h('div', { class: 'nc-modal-stub' }, this.$slots.default)
	},
}

export const ncVue = {
	NcAvatar,
	NcButton,
	NcCheckboxRadioSwitch,
	NcEmptyContent,
	NcLoadingIcon,
	NcModal,
	NcTextField,
}

// Translations the l10n stub looks up; empty means English.
let catalog = {}

/**
 * Make the l10n stub translate through `table` (for example the
 * `translations` of l10n/fr.json). Pass nothing to go back to English;
 * a test that sets a table resets it before it ends.
 *
 * @param {object} [table] English key to translation
 */
export function useTranslations(table = {}) {
	catalog = table
}

/**
 * Replace `{key}` placeholders the way @nextcloud/l10n does, after an optional catalog lookup.
 *
 * @param {string} app app id, ignored by the stub
 * @param {string} text English source string
 * @param {object} [vars] placeholder values by key
 * @return {string} the translated text with placeholders filled in
 */
function translate(app, text, vars) {
	const translated = Object.hasOwn(catalog, text) ? catalog[text] : text
	return translated.replace(/{(\w+)}/g, (match, key) => (vars && key in vars ? String(vars[key]) : match))
}

export const l10n = { translate, t: translate }
