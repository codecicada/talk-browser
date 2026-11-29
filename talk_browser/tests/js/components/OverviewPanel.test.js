// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount } from './mount.js'
import OverviewPanel from '../../../src/components/OverviewPanel.vue'

vi.mock('@nextcloud/vue', () => import('./stubs.js').then(m => m.ncVue))
vi.mock('@nextcloud/l10n', () => import('./stubs.js').then(m => m.l10n))
vi.mock('@nextcloud/router', () => ({ getRootUrl: () => '/nc' }))

function shared(id, file) {
	return {
		id,
		timestamp: 1700000000 + id,
		messageParameters: { file: { id: String(100 + id), name: `item-${id}`, ...file } },
	}
}

function mountOverview(overviewData) {
	return mount(OverviewPanel, { propsData: { overviewData } })
}

function section(wrapper, title) {
	return wrapper.findAll('section').wrappers.find(s => s.find('h2').text() === title)
}

describe('OverviewPanel', () => {
	afterEach(() => {
		delete window.OC
	})

	describe('Files section MIME icons', () => {
		it('uses OC.MimeType.getIconUrl for each file', () => {
			window.OC = { MimeType: { getIconUrl: mime => `/icons/${mime}.svg` } }
			const wrapper = mountOverview({ file: [shared(1, { mimetype: 'application/pdf' })] })

			const icon = section(wrapper, 'Files').find('img.overview__item-icon')
			expect(icon.attributes('src')).toBe('/icons/application/pdf.svg')
		})

		it('asks for the generic octet-stream icon when the MIME type is missing', () => {
			const getIconUrl = vi.fn(mime => `/icons/${mime}.svg`)
			window.OC = { MimeType: { getIconUrl } }
			const wrapper = mountOverview({ file: [shared(1, {})] })

			expect(getIconUrl).toHaveBeenCalledWith('application/octet-stream')
			expect(section(wrapper, 'Files').find('img.overview__item-icon').attributes('src'))
				.toBe('/icons/application/octet-stream.svg')
		})

		it('falls back to file.svg when OC.MimeType is unavailable', () => {
			const wrapper = mountOverview({ file: [shared(1, { mimetype: 'application/pdf' })] })

			expect(section(wrapper, 'Files').find('img.overview__item-icon').attributes('src'))
				.toBe('/core/img/filetypes/file.svg')
		})

		it('keeps the CSS section icon for non-file sections', () => {
			window.OC = { MimeType: { getIconUrl: mime => `/icons/${mime}.svg` } }
			const wrapper = mountOverview({ audio: [shared(1, { mimetype: 'audio/mpeg' })] })

			const audio = section(wrapper, 'Audio')
			expect(audio.find('img').exists()).toBe(false)
			expect(audio.find('span.overview__item-icon').exists()).toBe(true)
		})
	})

	describe('media thumbnails', () => {
		it('builds the preview URL from a safe file id', () => {
			const wrapper = mountOverview({ media: [shared(1, { mimetype: 'image/png' })] })

			expect(wrapper.find('.overview__media-thumb img').attributes('src'))
				.toBe('/nc/index.php/core/preview?fileId=101&x=120&y=120&a=true')
		})

		it('renders no preview URL for an unsafe file id', () => {
			const wrapper = mountOverview({ media: [shared(1, { id: '1&x=9999', mimetype: 'image/png' })] })

			expect(wrapper.find('.overview__media-thumb img').attributes('src') || '').toBe('')
		})
	})

	it('shows the empty state when nothing was shared', () => {
		const wrapper = mountOverview({})

		expect(wrapper.find('.nc-empty-content-stub__name').text()).toBe('No shared content yet')
	})
})
