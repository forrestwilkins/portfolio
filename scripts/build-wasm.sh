#!/usr/bin/env bash
set -euo pipefail

repo_root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$repo_root"

for name in stars psych slots-scene field-guide; do
  package_dir="view/wasm/${name//-/_}_pkg"

  wasm-pack build "crates/$name" \
    --target web \
    --out-dir "../../$package_dir" \
    --release

  # wasm-pack drops a `.gitignore` containing `*` in its output directory. The
  # generated package is committed so the frontend artifact image stays
  # Node-only, so remove it.
  rm -f "$package_dir/.gitignore"
done

"$repo_root/scripts/check-artifacts.sh" write wasm
