# HeadAudio for big3d2d

Security review branch · 27 December 2026 · [upstream base fda35c9b](https://github.com/met4citizen/HeadAudio/tree/fda35c9b21197001787ddebdc877e0cd05ffc52e)

## Local audio to mouth shapes

Use a dedicated HTTPS origin. Serve the reviewed `modules/` directory, `game_local.mjs` and `dist/model-en-mixed.bin` from the web root. No microphone or external service is needed. The model path is fixed. The loader omits credentials, rejects redirects, bounds response size and verifies its SHA-256 before decoding.

```js
import { createGameNode } from "./game_local.mjs";
const node = await createGameNode(audioContext);
authorizedAudioSource.connect(node);
// Use node.update(deltaMs) from the render loop.
// On session end, disconnect the source and close the port.
authorizedAudioSource.disconnect(node);
node.disconnect();
node.port.close();
```

The game owns the audio source. If using a live microphone, get informed permission first, show recording state, and stop all media tracks on exit. The upstream cloud and tester pages are disabled. Keep authentication secrets out of the web client. Serve only the listed files and trusted application code with a self-only content security policy.

For development use Node 24, npm 11 and an isolated checkout. The lock includes cross-spawn 7.1.1 and updates the other flagged development dependencies. The checked-in distribution was rebuilt from the guarded loader. The upstream tests can regenerate a CSV fixture.

```sh
npm ci --ignore-scripts
node --test game_security.test.mjs
npm test -- --runInBand
npm run build
npm audit --ignore-scripts
```

AudioWorklet behavior, latency and character mapping need a browser and device test. This is a web module. A Godot-native bridge is a separate task.
