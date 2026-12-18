#!/usr/bin/env bash
set -euo pipefail

repo_root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$repo_root"
artifact_dir="deploy/artifacts/server"
temporary_dir="$(mktemp -d)"
trap 'rm -rf "$temporary_dir"' EXIT

docker buildx build \
  --platform linux/amd64 \
  --target server-artifact \
  --output "type=local,dest=$temporary_dir" \
  .

rm -rf "$artifact_dir"
mkdir -p "$artifact_dir"
cp "$temporary_dir/portfolio-api" "$artifact_dir/portfolio-api"

"$repo_root/scripts/check-artifacts.sh" write server
