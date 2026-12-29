#!/usr/bin/env bash
# Static build (no server, no database, no env) into out/
set -euo pipefail
cd "$(dirname "$0")/.."
node scripts/gen-sw.js
rm -rf .next out
STATIC_EXPORT=1 npx next build
rm -rf .next
echo "static site ready in out/"
