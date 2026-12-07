#!/bin/sh
# build then deploy to cloudflare
cd "$(dirname "$0")" && node build.mjs && npx -y wrangler@3 deploy
