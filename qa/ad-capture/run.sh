#!/usr/bin/env bash
set -euo pipefail

mode=${1:-full}
if [[ "$mode" != full && "$mode" != smoke ]]; then
  printf 'Usage: bash qa/ad-capture/run.sh [smoke|full]\n' >&2
  exit 2
fi
repo=$(cd "$(dirname "$0")/../.." && pwd)
suite="$repo/qa/ad-capture"
cd "$repo"

command -v npx >/dev/null || { printf 'Install Node.js and npm first.\n' >&2; exit 2; }
[[ -f node_modules/vite/bin/vite.js ]] || { printf 'Run npm ci in the workspace first.\n' >&2; exit 2; }
wrapper=${WG_PLAYWRIGHT_CLI:-"$HOME/.codex/skills/playwright/scripts/playwright_cli.sh"}
cli() {
  if [[ -x "$wrapper" ]]; then "$wrapper" "$@"
  else npx --yes --package @playwright/cli playwright-cli "$@"
  fi
}

browser=${WG_CHROMIUM:-}
if [[ -z "$browser" ]]; then
  cache=${PLAYWRIGHT_BROWSERS_PATH:-"$HOME/Library/Caches/ms-playwright"}
  if [[ ! -d "$cache" ]]; then
    cache="$HOME/.cache/ms-playwright"
  fi
  if [[ -d "$cache" ]]; then
    browser=$(find "$cache" -maxdepth 8 -path '*/chromium-*/*' \( -name 'Google Chrome for Testing' -o -name chrome -o -name chrome.exe \) -print | sort | tail -n 1)
  fi
fi
if [[ ! -x "$browser" ]]; then
  printf 'BLOCKED: Playwright Chromium was not found. Install chromium with playwright-cli install-browser chromium, or set WG_CHROMIUM to its executable.\n' >&2
  exit 2
fi

output=$(mktemp -d "${TMPDIR:-/tmp}/waitgoogle-ad-qa.XXXXXX")
output=$(cd "$output" && pwd)
session="wg-ad-qa-${output##*.}"
opened=0
server_pid=''
cleanup() {
  if [[ "$opened" == 1 ]]; then cli "-s=$session" close >"$output/close.log" 2>&1 || true; fi
  if [[ -n "$server_pid" ]]; then kill "$server_pid" 2>/dev/null || true; fi
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
printf 'Artifacts: %s\n' "$output"

export VITE_FIREBASE_API_KEY=mocked-waitgoogle-qa-key
export VITE_FIREBASE_PROJECT_ID=mocked-waitgoogle-qa
export VITE_FIREBASE_APP_ID=1:123456789:web:waitgoogleqa
if ! npx --yes --package node@24 -- node node_modules/vite/bin/vite.js build --outDir "$output/dist" >"$output/build.log" 2>&1; then
  cat "$output/build.log" >&2
  exit 2
fi

node "$suite/fixtures.mjs" "$output/sites.json" >"$output/server.log" 2>&1 &
server_pid=$!
for _ in {1..50}; do
  [[ -s "$output/sites.json" ]] && break
  sleep 0.1
done
if [[ ! -s "$output/sites.json" ]]; then
  cat "$output/server.log" >&2
  printf 'BLOCKED: loopback fixture server did not start.\n' >&2
  exit 2
fi

node --input-type=module - "$output" "$suite" "$browser" "$mode" <<'JS'
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const [output, suite, browser, mode] = process.argv.slice(2);
const sites = JSON.parse(readFileSync(join(output, 'sites.json')));
const dist = join(output, 'dist');
const manifestPath = join(dist, 'manifest.json');
const manifest = JSON.parse(readFileSync(manifestPath));
manifest.host_permissions.push('http://127.0.0.1/*');
// The suite drives the picker from the panel page, so grant the tab screenshot permission that the toolbar's
// activeTab grant gives a shopper.
manifest.host_permissions.push('<all_urls>');
writeFileSync(manifestPath, JSON.stringify(manifest));
writeFileSync(join(output, 'playwright.json'), JSON.stringify({
  browser: {
    launchOptions: {
      executablePath: browser,
      args: ['--disable-extensions-except=' + dist, '--load-extension=' + dist]
    }
  }
}));
const script = readFileSync(join(suite, 'suite.js'), 'utf8');
writeFileSync(join(output, 'suite.js'), script.replace('__WG_CONFIG__', JSON.stringify({ ...sites, output, mode })));
JS

cd "$output"
opened=1
if ! cli "-s=$session" open chrome://extensions --persistent --profile "$output/profile" --config "$output/playwright.json" >"$output/browser.log" 2>&1; then
  cat "$output/browser.log" >&2
  exit 2
fi
if ! cli "-s=$session" run-code --filename "$output/suite.js" >"$output/trace.log" 2>&1; then
  sed -n '/^### Error/,+4p' "$output/trace.log" >&2
  printf 'BLOCKED: the isolated browser did not return a test report.\n' >&2
  exit 2
fi
node --input-type=module - "$output" <<'JS'
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const output = process.argv[2];
const lines = readFileSync(join(output, 'trace.log'), 'utf8').split('\n');
const index = lines.indexOf('### Result');
if (index < 0) throw new Error('Browser results missing from trace.log');
const result = JSON.parse(lines[index + 1]);
writeFileSync(join(output, 'results.json'), JSON.stringify(result, null, 2) + '\n');
for (const row of result.results) console.log(row.id, row.status, row.reason || '');
if (result.cloudRequestAttempts || result.results.some(row => row.status === 'FAIL')) process.exitCode = 1;
JS
