const path = "dist/model-en-mixed.bin", group = "dist";
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { checkedAsset } from "./modules/game-assets.mjs";

globalThis.location = new URL("https://game.invalid/");
const bytes = await readFile(new URL(path, import.meta.url));

test("same-origin approved asset, no cookies, no redirects", async () => {
  globalThis.fetch = async (url, opts) => {
    assert.equal(url.href, location.href + path);
    assert.equal(opts.mode, "same-origin");
    assert.equal(opts.credentials, "omit");
    assert.equal(opts.redirect, "error");
    return new Response(bytes);
  };
  assert.deepEqual(Buffer.from(await checkedAsset(path, group)), bytes);
});

test("wrong type, remote, traversal and unknown paths are refused before fetch", async () => {
  let calls = 0;
  globalThis.fetch = () => { calls++; };
  for (const bad of ["https://outside.invalid/" + path, "../" + path, path + "?q=1",
                     "//outside.invalid/" + path, "__proto__", "other", null]) {
    await assert.rejects(checkedAsset(bad, group));
  }
  await assert.rejects(checkedAsset(path, "wrong"));
  assert.equal(calls, 0);
});

test("truncated, oversized, changed and redirected responses fail closed", async () => {
  const copy = Buffer.from(bytes);
  copy[0] ^= 1;
  for (const body of [bytes.subarray(1), Buffer.concat([bytes, Buffer.of(0)]), copy]) {
    globalThis.fetch = async () => new Response(body);
    await assert.rejects(checkedAsset(path, group));
  }
  globalThis.fetch = async () => ({ ok: true, redirected: true, body: new Response(bytes).body });
  await assert.rejects(checkedAsset(path, group));
});

test("the approved model decodes and a changed one cannot reach the classifier", async () => {
  const { Training } = await import("./modules/training.mjs");
  const training = new Training();
  globalThis.fetch = async () => new Response(bytes);
  assert.ok((await training.loadModel(path)).model.length > 0);
  globalThis.fetch = async () => new Response(new Uint8Array(bytes.length));
  await assert.rejects(training.loadModel(path), /digest/);
});

test("importing the local wrapper does not acquire a microphone", async () => {
  globalThis.AudioWorkletNode = class {};
  const { createGameNode } = await import("./game_local.mjs");
  await assert.rejects(createGameNode({}), /Local worklet/);
});
