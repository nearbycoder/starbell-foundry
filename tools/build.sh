#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
BLOOD="${BLOOD:-$HOME/.blood/toolchains/v0.0.24/blood}"
if [[ ! -x "$BLOOD" ]]; then BLOOD=$(command -v blood); fi
"$BLOOD" --version | grep -F "blood 0.0.24 "
# Blood requires the object cache to live outside of the checkout.
if [[ -z "${STARBELL_CACHE:-}" ]]; then
  STARBELL_CACHE=$(mktemp -d "${TMPDIR:-/tmp}/starbell.XXXXXXXX")
  trap 'rm -rf -- "$STARBELL_CACHE"' EXIT
fi
mkdir -p "$STARBELL_CACHE/tmp"
export XDG_CACHE_HOME="$STARBELL_CACHE/cache" BLOOD_DB="$STARBELL_CACHE/db" TMPDIR="$STARBELL_CACHE/tmp"
if [[ "${1:-}" == check ]]; then
  "$BLOOD" test
  "$BLOOD" check
  "$BLOOD" lint
fi
"$BLOOD" build sim --emit cdylib --target wasm32-unknown-unknown --release -o "$STARBELL_CACHE/game.wasm"
node tools/bindings.mjs "$STARBELL_CACHE/game.wasm"
install -m 644 "$STARBELL_CACHE/game.wasm" docs/play/game.wasm
node tools/release.mjs
