// A branch preview (played at /preview/<branch>/) is on the same site as the real game, so it would
// share its saves and settings. In a preview build every stored name gets a prefix: testing a preview
// never touches your real franchise, and your real saves don't show up in the preview.
const base = (typeof import.meta !== "undefined" && import.meta.env?.BASE_URL) || "";
export const IS_PREVIEW = base.includes("/preview/");
if (IS_PREVIEW && typeof globalThis.Storage !== "undefined") {
  const pre = `preview:${base}:`, P = globalThis.Storage.prototype, get = P.getItem, set = P.setItem, rm = P.removeItem;
  P.getItem = function (k) { return get.call(this, pre + k); };
  P.setItem = function (k, v) { return set.call(this, pre + k, v); };
  P.removeItem = function (k) { return rm.call(this, pre + k); };
}
