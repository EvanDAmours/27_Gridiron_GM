// Compresses saves off the main thread so autosaving never stutters the game.
import { encodeSave } from "./saveCodec.js";

self.onmessage = ({ data: { id, key, value } }) => {
  self.postMessage({ id, key, str: encodeSave(value) });
};
