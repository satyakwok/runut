#!/bin/sh
# site/build.sh OUT: checks, tests and builds the website into the folder OUT.
# It works on a copy with its own workspace, so that building runut never needs the site's packages.
set -eu
cd "$(dirname "$0")/.."
mkdir -p "$1"
out=$(cd "$1" && pwd)
rm -rf .site
mkdir .site
git ls-files -co --exclude-standard -z | xargs -0 cp --parents -t .site
cd .site
cp site/workspace.blood site/package.lock .
blood pkg fetch
blood check
lint=$(blood lint)
echo "$lint"
echo "$lint" | tail -n 1 | grep -qx 'ok: 0 lint findings'
blood test
blood build --release runut.main -o runut
blood build web.open --target wasm32-unknown-unknown --emit cdylib --release --opt z -o "$out/app.wasm"
node web/check.mjs "$out/app.wasm" runut tests/fixtures/*.log
blood run --release site.main -- "$out"
