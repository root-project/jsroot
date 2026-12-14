// Used by both the full entry (mod.js) and the decode-only entry (decode.js).

const MAX_WASM_USIZE = 0xffff_ffff;

export function maxDecompressedSize(options) {
  const max = options?.maxDecompressedSize;
  if (max === undefined) return undefined;
  if (!Number.isSafeInteger(max) || max < 0 || max > MAX_WASM_USIZE) {
    throw new RangeError(
      "maxDecompressedSize must be an integer from 0 to 4294967295",
    );
  }
  return max;
}

// Wraps one WASM build's Decompressor class with option checks and a
// `free()` that is safe to call twice.
export function decompressorClass(WasmDecompressor) {
  const decompressorInner = new WeakMap();

  function getDecompressorInner(decompressor) {
    const inner = decompressorInner.get(decompressor);
    if (!inner) {
      throw new TypeError("invalid or freed Decompressor");
    }
    return inner;
  }

  return class Decompressor {
    constructor() {
      decompressorInner.set(this, new WasmDecompressor());
    }

    static withDict(dict) {
      const decompressor = new Decompressor();
      getDecompressorInner(decompressor).free();
      decompressorInner.set(decompressor, WasmDecompressor.withDict(dict));
      return decompressor;
    }

    decompress(input, options) {
      return getDecompressorInner(this).decompress(
        input,
        maxDecompressedSize(options),
      );
    }

    free() {
      const inner = decompressorInner.get(this);
      if (!inner) return;
      decompressorInner.delete(this);
      inner.free();
    }

    [Symbol.dispose]() {
      this.free();
    }
  };
}

const NODE_FS = "node:fs/promises";

export async function loadWasmBytes(url) {
  if (url.protocol === "file:" && globalThis.process?.versions?.node) {
    // getBuiltinModule keeps bundlers from seeing a Node import.
    const fs = globalThis.process.getBuiltinModule?.("node:fs/promises") ??
      await import(/* webpackIgnore: true */ /* @vite-ignore */ NODE_FS);
    return fs.readFile(url);
  }

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`failed to fetch ${url}: HTTP ${response.status}`);
  }
  return response.arrayBuffer();
}
