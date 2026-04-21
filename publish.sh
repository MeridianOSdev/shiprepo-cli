#!/usr/bin/env bash
# Publish @shiprepo/cli to npm. Requires `npm login` or NPM_TOKEN env var.
set -euo pipefail
cd "$(dirname "$0")/shiprepo-cli"
npm install --no-audit --no-fund
npm publish --access public
echo "Published. Verify: https://www.npmjs.com/package/@shiprepo/cli"
