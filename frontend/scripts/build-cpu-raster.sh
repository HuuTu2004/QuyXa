#!/usr/bin/env bash
set -euo pipefail

frontend_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
source_dir="$frontend_dir/src/graphics/cpu"
build_dir="$(mktemp -d)"
trap 'rm -rf -- "$build_dir"' EXIT

wasm_linker=(wasm-ld)
if ! command -v wasm-ld >/dev/null; then
  # rust-lld ships the WebAssembly linker even on hosts without wasm-ld.
  rust_host="$(rustc -vV | sed -n 's/^host: //p')"
  wasm_linker=("$(rustc --print sysroot)/lib/rustlib/$rust_host/bin/rust-lld" -flavor wasm)
fi

compile_flags=(
  --target=wasm32 -O3 -msimd128 -mbulk-memory -mnontrapping-fptoint
  -ffreestanding -fno-builtin -Wall -Wextra -Werror
)
link_flags=(
  --no-entry --export-memory --export=__heap_base --export=clear --export=triangles --export=lines --export=sharpen
  --strip-all --initial-memory=131072 -z stack-size=32768
)
"${CLANG:-clang}" "${compile_flags[@]}" -c "$source_dir/raster.c" -o "$build_dir/raster.o"
"${wasm_linker[@]}" "${link_flags[@]}" "$build_dir/raster.o" -o "$build_dir/raster.wasm"
install -m 644 -- "$build_dir/raster.wasm" "$source_dir/raster.wasm"
