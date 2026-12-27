const assets = {
  "dist/model-en-mixed.bin": [
    "dist",
    14352,
    "0358f68989b5861f9b7d18871b010fa6cbf88a53bda4954a954d8c548bbcf251"
  ]
};

// Only same-origin, immutable site assets. Never send cookies or follow redirects.
export async function checkedAsset(path, group) {
  const item = Object.hasOwn(assets, path) && assets[path];
  if (!item || item[0] !== group || typeof path !== "string") {
    throw new Error("Unreviewed game asset");
  }
  const [, size, digest] = item;
  const response = await fetch(new URL("/" + path, globalThis.location.origin), {
    credentials: "omit", mode: "same-origin", redirect: "error", referrerPolicy: "no-referrer"
  });
  if (!response.ok || response.redirected || !response.body) {
    throw new Error("Cannot fetch game asset");
  }
  const reader = response.body.getReader();
  const data = new Uint8Array(size);
  let offset = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      if (offset + value.length > size) throw new Error("Oversized asset");
      data.set(value, offset);
      offset += value.length;
    }
  } finally {
    await reader.cancel();
  }
  if (offset !== size) throw new Error("Truncated asset");
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", data));
  const hex = Array.from(hash, b => b.toString(16).padStart(2, "0")).join("");
  if (hex !== digest) throw new Error("Game asset digest mismatch");
  return data.buffer;
}
