// Keep the two local clips outside the journal and out of the timer's hot path.
async function withStore(mode, operation) {
  const db = await new Promise((resolve, reject) => {
    const req = indexedDB.open("emberdesk-sounds", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("clips");
    req.onerror = () => reject(req.error);
    req.onsuccess = () => resolve(req.result);
  });
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction("clips", mode);
      const req = operation(tx.objectStore("clips"));
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}
export async function importClip(slot, file) {
  if (!file || file.size > 5 * 1024 * 1024 || file.size === 0)
    throw Error("Use a playable audio file up to 5 MB.");
  const url = URL.createObjectURL(file),
    audio = new Audio();
  try {
    await new Promise((resolve, reject) => {
      const fail = () => reject(Error("Use a playable audio file up to 5 MB."));
      const timer = setTimeout(fail, 5000);
      audio.onloadeddata = () => {
        clearTimeout(timer);
        resolve();
      };
      audio.onerror = () => {
        clearTimeout(timer);
        fail();
      };
      audio.preload = "auto";
      audio.src = url;
    });
    await withStore("readwrite", (s) => s.put(file, slot));
  } finally {
    audio.removeAttribute("src");
    audio.load();
    URL.revokeObjectURL(url);
  }
}
export async function playClip(slot) {
  const file = await withStore("readonly", (s) => s.get(slot));
  if (!file) throw Error("Missing clip");
  const url = URL.createObjectURL(file),
    audio = new Audio(url);
  try {
    await new Promise((resolve, reject) => {
      let limit;
      const timeout = setTimeout(
        () => reject(Error("Audio unavailable")),
        6000,
      );
      const finish = () => {
        clearTimeout(timeout);
        clearTimeout(limit);
        resolve();
      };
      audio.onended = finish;
      audio.onerror = () => {
        clearTimeout(timeout);
        clearTimeout(limit);
        reject(Error("Audio unavailable"));
      };
      audio
        .play()
        .then(() => {
          limit = setTimeout(finish, 3000);
        })
        .catch((e) => {
          clearTimeout(timeout);
          reject(e);
        });
    });
  } finally {
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
    URL.revokeObjectURL(url);
  }
}
