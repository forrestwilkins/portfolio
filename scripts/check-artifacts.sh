#!/usr/bin/env bash
set -euo pipefail

# Fingerprints the sources that feed each committed build output, so a deploy
# can refuse artifacts that no longer match the code. Mirrors the
# check-*-artifact.sh pair in praxis-live.
#
#   scripts/check-artifacts.sh check [target...]   # fails if stale
#   scripts/check-artifacts.sh write [target...]   # records the fingerprint

repo_root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$repo_root"

sha=(shasum -a 256)
if command -v sha256sum >/dev/null 2>&1; then
  sha=(sha256sum)
fi

fingerprint() {
  find "$@" \
    \( -name node_modules -o -name target -o -name __pycache__ \) -prune -o \
    -type f ! -name .DS_Store ! -name '*.tsbuildinfo' ! -name .source-checksum \
    -print0 \
    | LC_ALL=C sort -z | xargs -0 "${sha[@]}" | "${sha[@]}" | cut -d ' ' -f 1
}

# Shared build inputs; a change to any of these invalidates every artifact
common=(package.json package-lock.json .npmrc tsconfig.json .dockerignore)

mode="${1:-check}"
case "$mode" in
  check|write) [[ $# -gt 0 ]] && shift ;;
  *) echo "Usage: check-artifacts.sh [check|write] [wasm|stars|psych|slots-scene|field-guide|server|client ...]" >&2; exit 1 ;;
esac
targets=("$@")
[[ ${#targets[@]} -eq 0 ]] && targets=(wasm server client)

expanded=()
for target in "${targets[@]}"; do
  if [[ "$target" == wasm ]]; then
    expanded+=(stars psych slots-scene field-guide)
  else
    expanded+=("$target")
  fi
done
targets=("${expanded[@]}")

for target in "${targets[@]}"; do
  case "$target" in
    stars)
      dir="view/wasm/stars_pkg"
      output="stars_bg.wasm"
      sum="$(fingerprint crates/stars crates/nebula)"
      rebuild="npm run wasm:build"
      ;;
    psych)
      dir="view/wasm/psych_pkg"
      output="psych_bg.wasm"
      sum="$(fingerprint crates/psych)"
      rebuild="npm run wasm:build"
      ;;
    slots-scene)
      dir="view/wasm/slots_scene_pkg"
      output="slots_scene_bg.wasm"
      sum="$(fingerprint crates/slots-scene crates/nebula)"
      rebuild="npm run wasm:build"
      ;;
    field-guide)
      dir="view/wasm/field_guide_pkg"
      output="field_guide_bg.wasm"
      sum="$(fingerprint crates/field-guide view/pages/field-guide.tsx)"
      rebuild="npm run wasm:build"
      ;;
    server)
      dir="deploy/artifacts/server"
      output="portfolio-api"
      sum="$(fingerprint api/src api/Cargo.toml api/Cargo.lock Dockerfile .dockerignore)"
      rebuild="npm run build:server-artifact"
      ;;
    client)
      dir="deploy/artifacts/frontend-dist"
      output="index.html"
      sum="$(fingerprint view vite.config.ts tsconfig.view.json \
              eslint.config.js deploy/Dockerfile.frontend-artifact "${common[@]}")"
      rebuild="npm run build:client-artifact"
      ;;
    *) echo "Unknown target: $target" >&2; exit 1 ;;
  esac

  file="$dir/.source-checksum"
  if [[ "$mode" == write ]]; then
    mkdir -p "$dir"
    printf '%s\n' "$sum" > "$file"
    echo "recorded $target"
  elif [[ ! -s "$dir/$output" || ! -f "$file" || "$(cat "$file")" != "$sum" ]]; then
    echo "The $target artifact is stale or missing. Run: $rebuild" >&2
    exit 1
  fi
done

if [[ "$mode" == check ]]; then
  echo "artifacts up to date: ${targets[*]}"
fi
