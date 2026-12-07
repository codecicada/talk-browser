#!/bin/sh
# Checks the release archives the App Store and manual installs receive:
#   talk_browser-<version>.tar.gz and talk_browser-<version>.zip in <dir>.
# Fails unless both hold one top-level talk_browser/ folder with
# appinfo/info.xml, both list the same files, and the tarball is at most
# 20 MB (the App Store limit).
# Usage, from the app folder: sh scripts/check-archives.sh <version> [dir]
# <dir> defaults to .. (where `make archives` writes them).
set -eu

APP_ID=talk_browser
MAX_BYTES=20000000

version=${1:?usage: check-archives.sh <version> [dir]}
dir=${2:-..}
tarball="$dir/$APP_ID-$version.tar.gz"
zipfile="$dir/$APP_ID-$version.zip"

fail() {
	echo "check-archives: $*" >&2
	exit 1
}

for archive in "$tarball" "$zipfile"; do
	[ -f "$archive" ] || fail "missing $archive"
done

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

# File entries only, sorted, without a leading ./
tar -tzf "$tarball" | sed 's#^\./##' | grep -v '/$' | LC_ALL=C sort > "$tmp/tar"
unzip -Z1 "$zipfile" | grep -v '/$' | LC_ALL=C sort > "$tmp/zip"

for kind in tar zip; do
	others=$(cut -d/ -f1 "$tmp/$kind" | LC_ALL=C sort -u | grep -vx "$APP_ID" || :)
	[ -z "$others" ] || fail "$kind archive has top-level entries other than $APP_ID/: $others"
	grep -qx "$APP_ID/appinfo/info.xml" "$tmp/$kind" || fail "$kind archive has no $APP_ID/appinfo/info.xml"
done

if ! diff -u "$tmp/zip" "$tmp/tar" > "$tmp/diff"; then
	cat "$tmp/diff" >&2
	fail "zip and tar.gz list different files"
fi

size=$(wc -c < "$tarball" | tr -d ' ')
[ "$size" -le "$MAX_BYTES" ] || fail "$tarball is $size bytes, over the $MAX_BYTES-byte App Store limit"

echo "check-archives: $APP_ID $version archives OK ($(wc -l < "$tmp/tar" | tr -d ' ') files, tarball $size bytes)"
