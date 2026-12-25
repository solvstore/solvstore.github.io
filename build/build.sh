#!/bin/sh
set -e
cd /downloads
# Keep previous hashed assets in place: a browser still holding an older
# index.html asks for the old hashed file and must still get it.
mkdir -p solv-site/assets
./node_modules/.bin/esbuild solv-build/entry.tsx \
  --bundle --minify --format=iife --target=es2017 --charset=utf8 \
  --outdir=solv-site/assets --entry-names='app.[hash]' --asset-names='[name]-[hash]' \
  --loader:.woff2=file
node solv-build/seo.mjs
cp solv-build/sitemap.xml solv-site/sitemap.xml
cp solv-build/robots.txt solv-site/robots.txt
cp solv-build/manifest.webmanifest solv-site/manifest.webmanifest
cp solv-build/sw.js solv-site/sw.js
cp solv-build/offline.html solv-site/offline.html
node solv-build/routes.mjs
rm -rf solv-site/photos
cp -r solv-file/public/photos solv-site/photos
# The owner app is built separately into its own repo (solv-admin), never here.
rm -rf solv-site/admin
ls -la solv-site solv-site/admin
