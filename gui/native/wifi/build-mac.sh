#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p build
for cpu in arm64 x86_64; do
  xcrun swiftc -O -target "$cpu-apple-macos12.0" main.swift -o "build/wifi-$cpu"
done
xcrun lipo -create build/wifi-arm64 build/wifi-x86_64 -output build/raptor-wifi
xcrun lipo build/raptor-wifi -verify_arch arm64 x86_64
