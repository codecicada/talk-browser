// Checks the release-archive version guard: `make check-version` and
// `make release` must refuse to go on when appinfo/info.xml and package.json
// declare different versions. Each case runs make in a throwaway copy of the
// Makefile, the check script and the two files it reads, so the real tree is
// never touched.
import { spawnSync } from 'node:child_process'
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'

const appRoot = fileURLToPath(new URL('../../', import.meta.url))
const dirs = []

// Builds a temp app folder with the given versions and a stub `npm` that
// leaves a marker file if anything tries to build.
function makeApp(infoVersion, packageVersion) {
	const root = mkdtempSync(join(tmpdir(), 'tb-release-'))
	dirs.push(root)
	const app = join(root, 'talk_browser')
	mkdirSync(join(app, 'appinfo'), { recursive: true })
	mkdirSync(join(app, 'scripts'))
	copyFileSync(join(appRoot, 'Makefile'), join(app, 'Makefile'))
	copyFileSync(join(appRoot, 'scripts/check-version.js'), join(app, 'scripts/check-version.js'))

	const info = readFileSync(join(appRoot, 'appinfo/info.xml'), 'utf8')
	writeFileSync(join(app, 'appinfo/info.xml'), info.replace(/<version>[^<]*<\/version>/, `<version>${infoVersion}</version>`))

	const pkg = JSON.parse(readFileSync(join(appRoot, 'package.json'), 'utf8'))
	writeFileSync(join(app, 'package.json'), JSON.stringify({ ...pkg, version: packageVersion }, null, 2))

	const bin = join(root, 'bin')
	mkdirSync(bin)
	writeFileSync(join(bin, 'npm'), '#!/bin/sh\ntouch "$BUILD_MARKER"\n')
	chmodSync(join(bin, 'npm'), 0o755)

	const marker = join(root, 'build-ran')
	const run = (target) => spawnSync('make', [target], {
		cwd: app,
		encoding: 'utf8',
		env: { ...process.env, PATH: `${bin}:${process.env.PATH}`, BUILD_MARKER: marker },
	})
	return { root, app, run, marker }
}

// Sorted file entries (folders left out) of a .zip or .tar.gz archive.
function archiveFiles(path) {
	const listing = path.endsWith('.zip')
		? spawnSync('unzip', ['-Z1', path], { encoding: 'utf8' })
		: spawnSync('tar', ['-tzf', path], { encoding: 'utf8' })
	expect(listing.status, listing.stderr).toBe(0)
	return listing.stdout.split('\n')
		.map((entry) => entry.replace(/^\.\//, ''))
		.filter((entry) => entry && !entry.endsWith('/'))
		.sort()
}

const topFolders = (files) => [...new Set(files.map((entry) => entry.split('/')[1]))].sort()

afterEach(() => {
	while (dirs.length) rmSync(dirs.pop(), { recursive: true, force: true })
})

describe('make check-version', () => {
	it('passes when info.xml and package.json agree', () => {
		const { run } = makeApp('1.0.13', '1.0.13')
		const result = run('check-version')
		expect(result.status, result.stdout + result.stderr).toBe(0)
	})

	it('fails and names both versions when they differ', () => {
		const { run } = makeApp('1.0.13', '1.0.12')
		const result = run('check-version')
		const output = result.stdout + result.stderr
		expect(result.status).not.toBe(0)
		expect(output).toContain('1.0.13')
		expect(output).toContain('1.0.12')
	})
})

describe('make release', () => {
	it('stops before building when the versions differ', () => {
		const { run, marker } = makeApp('1.0.13', '1.0.12')
		const result = run('release')
		expect(result.status).not.toBe(0)
		expect(existsSync(marker), 'npm ran, so the build started').toBe(false)
	})

	// Styles ship inside the JS bundle, so css/ is not a runtime folder. A
	// stray, gitignored css/ in the working tree must not reach the archive.
	it('archives exactly the runtime folders, leaving out a stray css/', () => {
		const { root, app, run } = makeApp('1.0.13', '1.0.13')
		for (const dir of ['lib', 'templates', 'js', 'img', 'l10n', 'css', 'src']) {
			mkdirSync(join(app, dir), { recursive: true })
			writeFileSync(join(app, dir, 'file.txt'), dir)
		}

		const result = run('release')
		expect(result.status, result.stdout + result.stderr).toBe(0)

		const runtime = ['appinfo', 'img', 'js', 'l10n', 'lib', 'templates']
		const zipFiles = archiveFiles(join(root, 'talk_browser-1.0.13.zip'))
		const tarFiles = archiveFiles(join(root, 'talk_browser-1.0.13.tar.gz'))
		expect(topFolders(zipFiles)).toEqual(runtime)
		expect(topFolders(tarFiles)).toEqual(runtime)
		expect(tarFiles).toEqual(zipFiles)
	})
})

describe('scripts/check-archives.sh', () => {
	const script = join(appRoot, 'scripts/check-archives.sh')

	// Builds talk_browser-1.0.13.{zip,tar.gz} in a temp folder from the given
	// file lists (paths relative to the archive root).
	function archivesWith(zipEntries, tarEntries) {
		const root = mkdtempSync(join(tmpdir(), 'tb-archives-'))
		dirs.push(root)
		const pack = (entries, cmd) => {
			const src = mkdtempSync(join(root, 'src-'))
			for (const entry of entries) {
				mkdirSync(join(src, entry, '..'), { recursive: true })
				writeFileSync(join(src, entry), entry)
			}
			const tops = [...new Set(entries.map((entry) => entry.split('/')[0]))]
			const result = spawnSync(cmd[0], [...cmd.slice(1), ...tops], { cwd: src, encoding: 'utf8' })
			expect(result.status, result.stderr).toBe(0)
		}
		pack(zipEntries, ['zip', '-qr', join(root, 'talk_browser-1.0.13.zip')])
		pack(tarEntries, ['tar', '-czf', join(root, 'talk_browser-1.0.13.tar.gz')])
		return spawnSync('sh', [script, '1.0.13', root], { encoding: 'utf8' })
	}

	const good = ['talk_browser/appinfo/info.xml', 'talk_browser/lib/A.php', 'talk_browser/js/main.js']

	it('passes for matching archives with one talk_browser/ folder', () => {
		const result = archivesWith(good, good)
		expect(result.status, result.stdout + result.stderr).toBe(0)
	})

	it('fails when the two archives list different files', () => {
		const result = archivesWith(good, [...good, 'talk_browser/js/extra.js'])
		expect(result.status).not.toBe(0)
		expect(result.stderr).toContain('talk_browser/js/extra.js')
	})

	it('fails when an archive has another top-level folder', () => {
		const odd = [...good, 'other/file.txt']
		const result = archivesWith(odd, odd)
		expect(result.status).not.toBe(0)
		expect(result.stderr).toContain('other')
	})

	it('fails when appinfo/info.xml is missing', () => {
		const noInfo = good.slice(1)
		const result = archivesWith(noInfo, noInfo)
		expect(result.status).not.toBe(0)
		expect(result.stderr).toContain('appinfo/info.xml')
	})
})

describe('make stage and make archives', () => {
	function stagedApp() {
		const app = makeApp('1.0.13', '1.0.13')
		for (const dir of ['lib', 'templates', 'js', 'img', 'l10n']) {
			mkdirSync(join(app.app, dir), { recursive: true })
			writeFileSync(join(app.app, dir, 'file.txt'), dir)
		}
		return app
	}

	// A signing step writes appinfo/signature.json into the staged folder. A
	// later stage must start clean, so an old signature never ships.
	it('stage drops files left from an earlier run', () => {
		const { root, run } = stagedApp()
		const stale = join(root, 'build/talk_browser/appinfo/signature.json')
		mkdirSync(join(root, 'build/talk_browser/appinfo'), { recursive: true })
		writeFileSync(stale, '{}')

		const result = run('stage')
		expect(result.status, result.stdout + result.stderr).toBe(0)
		expect(existsSync(stale)).toBe(false)
		expect(existsSync(join(root, 'build/talk_browser/appinfo/info.xml'))).toBe(true)
	})

	it('archives packs the staged folder as it stands, without building', () => {
		const { root, run, marker } = stagedApp()
		expect(run('stage').status).toBe(0)
		writeFileSync(join(root, 'build/talk_browser/appinfo/signature.json'), '{}')

		const result = run('archives')
		expect(result.status, result.stdout + result.stderr).toBe(0)
		expect(existsSync(marker), 'npm ran, so the build started').toBe(false)
		for (const name of ['talk_browser-1.0.13.zip', 'talk_browser-1.0.13.tar.gz']) {
			expect(archiveFiles(join(root, name))).toContain('talk_browser/appinfo/signature.json')
		}
	})
})
