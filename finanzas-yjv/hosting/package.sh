#!/bin/bash
# Build from the Flask sources in an isolated staging directory.
set -eu
root=$(cd "$(dirname "$0")/.." && pwd)
target=${1:?Supply an empty staging directory}
mkdir -p "$target"
cd "$target"
npm install --no-audit --no-fund netlify-cli@23.15.1 @netlify/blobs@10.7.13 tesseract.js-core@6.0.0
uv python install 3.12.16 --install-dir runtime
python_dir=runtime/cpython-3.12.16-linux-x86_64-gnu
uv pip install --python "$python_dir/bin/python3.12" --target deps -r "$root/requirements.txt"
mkdir -p server/bin server/lib public
cp "$python_dir/bin/python3.12" server/bin/
cp -r "$python_dir/lib/python3.12" server/lib/
cp -r deps/* server/
cp "$root"/{app,banking,hosting/bridge}.py server/
cp "$root/hosting/tesseract" node_modules/tesseract.js-core/tesseract-core-lstm.wasm.js /usr/share/tesseract-ocr/*/tessdata/spa.traineddata server/bin/
cp -r "$root/hosting"/{functions,netlify.toml} .
cp -r "$root/static" public/
cp "$root/static/"{index,privacidad,condiciones}.html public/
