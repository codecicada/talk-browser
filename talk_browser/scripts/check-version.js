// Fails unless appinfo/info.xml and package.json declare the same version.
// Nextcloud installs the version in info.xml, while `make release` names the
// archive after package.json, so the two must agree before a release is built.
// Run from the app folder: `node scripts/check-version.js` (or `make check-version`).
const fs = require('fs')
const path = require('path')

const appDir = path.resolve(__dirname, '..')
const infoXml = fs.readFileSync(path.join(appDir, 'appinfo/info.xml'), 'utf8')
const info = (infoXml.match(/<version>([^<]+)<\/version>/) || [])[1]
const pkg = JSON.parse(fs.readFileSync(path.join(appDir, 'package.json'), 'utf8')).version

if (info !== pkg) {
	console.error(`Version mismatch: appinfo/info.xml is ${info}, package.json is ${pkg}`)
	process.exit(1)
}
console.log(`Version ${pkg} (appinfo/info.xml and package.json agree)`)
