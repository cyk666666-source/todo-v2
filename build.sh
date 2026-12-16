#!/bin/sh
set -eu
export NPM_CONFIG_REGISTRY='https://registry.npmjs.org/'
npm ci --registry='https://registry.npmjs.org/'
npm run build
cp server.mjs mock-api.mjs run.sh dist/
chmod 755 dist/run.sh
