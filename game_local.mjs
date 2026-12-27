import { HeadAudio } from "./modules/headaudio.mjs";

// The caller supplies an AudioContext and an authorized audio source.
// No permission prompt, microphone, recording, or cloud request is initiated here.
export async function createGameNode(context) {
  const worklet = new URL("./modules/headworklet.mjs", import.meta.url);
  if (worklet.origin !== location.origin) throw new Error("Local worklet required");
  await context.audioWorklet.addModule(worklet.href, { credentials: "omit" });
  const node = new HeadAudio(context);
  try {
    await node.loadModel("dist/model-en-mixed.bin");
    return node;
  } catch (error) {
    node.disconnect();
    node.port.close();
    throw error;
  }
}
