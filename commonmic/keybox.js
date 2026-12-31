// Someone's own AI key lives in this extension's private database. Scripts in web pages can read
// chrome.storage, but never this.
const KeyBox = (() => {
  const done = (request) => new Promise((resolve, reject) => { request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); });
  async function use(mode, act) {
    const open = indexedDB.open("commonmic-key", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("key");
    const box = await done(open);
    try { return await done(act(box.transaction("key", mode).objectStore("key"))); } finally { box.close(); }
  }
  const set = (key) => use("readwrite", (box) => (key ? box.put(key, "own") : box.delete("own")));
  // Before 0.8.0 the key was in chrome.storage. Move it, and only then remove the old copy.
  async function get() {
    const { apiKey } = await chrome.storage.local.get("apiKey");
    if (apiKey !== undefined) {
      if (apiKey) await set(apiKey);
      await chrome.storage.local.remove("apiKey");
    }
    return (await use("readonly", (box) => box.get("own"))) ?? "";
  }
  return { get, set };
})();
