#!/usr/bin/env bash
set -euo pipefail
project_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$project_root/apps/web"
npm run format:check
npm run typecheck
npm test
npm run build
npm run test:e2e
