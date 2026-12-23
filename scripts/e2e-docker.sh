#!/usr/bin/env sh
# Runs the kana-match e2e suite inside the pinned Playwright Docker image, the
# same image and CPU arch CI uses, so visual baselines match everywhere.
# Usage: scripts/e2e-docker.sh [playwright args], e.g. --update-snapshots
set -eu
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
VERSION="$(node -p "require('$ROOT/package-lock.json').packages['node_modules/@playwright/test'].version")"
IMAGE="mcr.microsoft.com/playwright:v${VERSION}-noble"

# Named volumes hide the host's node_modules (macOS-native binaries) from the Linux container.
docker run --rm --init --ipc=host --platform linux/amd64 \
  -e CI=1 -e HOME=/root \
  -v "$ROOT":/work \
  -v kana-match-e2e-root-modules:/work/node_modules \
  -v kana-match-e2e-app-modules:/work/apps/kana-match/node_modules \
  -w /work "$IMAGE" \
  sh -c 'npm ci --no-audit --no-fund --loglevel=error && cd apps/kana-match && npx playwright test "$@"' e2e "$@"
