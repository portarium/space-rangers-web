"""Bootstrap the web compiler separately so CI can cache it before linking."""

from pathlib import Path

from build_support import output
from compiler import prepare_compiler
from targets import BuildConfig


if __name__ == "__main__":
    toolchain = Path(output("em-config", "LLVM_ROOT"))
    prepare_compiler(BuildConfig("wasm", True), toolchain)
