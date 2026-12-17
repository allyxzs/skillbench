#!/usr/bin/env bash
# Run after a clean build. Exercise the exact archive outside the source tree.
set -euo pipefail
target="${1:-release}"
mkdir -p "$target"
target="$(cd "$target" && pwd)"
version="$(node -p "require('./package.json').version")"
[[ "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]
echo "$version" > "$target/version.txt"
node --input-type=module - "$version" > "$target/notes.md" <<'JS'
import {readFileSync} from 'node:fs'
const section=readFileSync("CHANGELOG.md","utf8").split(/^## /m)
  .find(s=>s.startsWith(process.argv[2]+"\n"))
if (!section?.split("\n").slice(1).join("").trim()) throw Error("Missing changelog section")
console.log(section.slice(section.indexOf("\n")).trim())
JS
package="$(npm pack --ignore-scripts --silent --pack-destination "$target")"
mv "$target/$package" "$target/skillbench.tgz"
temp="$(mktemp -d)"
trap 'rm -rf "$temp"' EXIT
(
  cd "$temp"
  export npm_config_cache="$temp/cache"
  export npm_config_offline=true
  npx --yes "file:$target/skillbench.tgz" tour --out tour
  node -e "const r=require('./tour/report.json'); if (r.regressions !== 1 || r.passed || !r.demo) process.exit(1)"
  cp tour/report.html "$target/skillbench-demo.html"
  npx --yes "file:$target/skillbench.tgz" init trial --example json
  npx --yes "file:$target/skillbench.tgz" run trial/suite.json
)
(
  cd "$target"
  sha256sum skillbench.tgz skillbench-demo.html > SHA256SUMS
  sha256sum -c SHA256SUMS
)
