// Decode-only entry: a scalar WASM build without the encoder.
import {
  decompress as wasmDecompress,
  Decompressor as WasmDecompressor,
  decompressWithDict as wasmDecompressWithDict,
  Dictionary as _Dictionary,
  initSync,
} from "./pkg/decode/zrip_wasm.js";
import {
  decompressorClass,
  loadWasmBytes,
  maxDecompressedSize,
} from "./shared.js";

export const Dictionary = _Dictionary;
export const Decompressor = decompressorClass(WasmDecompressor);

let initialized = false;

export async function init() {
  if (initialized) return;

  // A literal URL lets bundlers find and emit exactly this file.
  const wasmUrl = new URL("./pkg/decode/zrip_wasm_bg.wasm", import.meta.url);
  const bytes = await loadWasmBytes(wasmUrl);
  initSync({ module: new WebAssembly.Module(bytes) });
  initialized = true;
}

export function initSyncFromBytes(bytes) {
  if (initialized) return;
  initSync({ module: new WebAssembly.Module(bytes) });
  initialized = true;
}

export function decompress(input, options) {
  return wasmDecompress(input, maxDecompressedSize(options));
}

export function decompressWithDict(input, dict, options) {
  return wasmDecompressWithDict(input, dict, maxDecompressedSize(options));
}
