#!/bin/bash
set -eu
cd "$(dirname "$0")"
python3 ../../package_app.py
cp ../../Penroom.html .
mkdir -p ../../dist
go mod download
cat "$(go env GOROOT)/LICENSE" \
    "$(go list -m -f '{{.Dir}}' github.com/jchv/go-webview2)/LICENSE" \
    "$(go list -m -f '{{.Dir}}' github.com/jchv/go-winloader)/LICENSE.md" \
    "$(go list -m -f '{{.Dir}}' golang.org/x/sys)/LICENSE" > NOTICE.txt
rsrc -arch amd64 -ico ../../penroom.ico -o resource.syso
GOOS=windows GOARCH=amd64 go build -trimpath -ldflags="-s -w -H=windowsgui" -o ../../dist/Penroom-Windows-x64.exe .
