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

		const zip = join(root, 'talk_browser-1.0.13.zip')
		const listing = spawnSync('unzip', ['-Z1', zip], { encoding: 'utf8' })
		expect(listing.status, listing.stderr).toBe(0)
		const folders = [...new Set(listing.stdout.split('\n')
			.map((entry) => entry.split('/')[1])
			.filter(Boolean))].sort()
		expect(folders).toEqual(['appinfo', 'img', 'js', 'l10n', 'lib', 'templates'])
	})
})
