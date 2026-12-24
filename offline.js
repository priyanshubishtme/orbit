// Separate from the small Linux home and JSON backups. A key-only cursor
// lets the shelf render without deserializing any audio or video.
function mediaStore(write, operation) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open("orbit-media", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("clips");
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction("clips", write ? "readwrite" : "readonly");
      const req = operation(tx.objectStore("clips"));
      tx.oncomplete = () => resolve(req.result);
      tx.onabort = () => reject(tx.error);
      db.close();
    };
  });
}
export const offline = {
  list: () => mediaStore(false, (store) => store.getAllKeys()),
  get: (key) => mediaStore(false, (store) => store.get(key)),
  save: (file) =>
    mediaStore(true, (store) =>
      store.put(file, [file.name, file.size, file.lastModified, file.type]),
    ),
  remove: (key) => mediaStore(true, (store) => store.delete(key)),
  clear: () => mediaStore(true, (store) => store.clear()),
};

export const size = (bytes) =>
  bytes < 1048576
    ? Math.ceil(bytes / 1024) + " KiB"
    : (bytes / 1048576).toFixed(1) + " MiB";
export function download(file) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
