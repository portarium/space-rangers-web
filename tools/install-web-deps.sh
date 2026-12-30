#!/usr/bin/env bash
set -euo pipefail
# Ubuntu's FPC bootstraps the pinned compiler in vendor/fpc.
sudo apt-get update
sudo apt-get install --no-install-recommends -y fp-compiler make cmake ninja-build pkg-config
