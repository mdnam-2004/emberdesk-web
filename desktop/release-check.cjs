// Check stable three-part GitHub tags once per online launch.
function createReleaseCheck(version, isOnline, fetchTag, notify) {
  let requested = false,
    available = false;
  return {
    get available() {
      return available;
    },
    async check() {
      if (requested || !isOnline()) return;
      requested = true;
      try {
        const match = /^v(\d+)\.(\d+)\.(\d+)$/.exec(await fetchTag());
        if (!match) return;
        const current = version.split(".").map(Number);
        const delta = match
          .slice(1)
          .map((n, i) => Number(n) - current[i])
          .find((n) => n !== 0);
        available = delta > 0;
        if (available) notify();
      } catch {
        /* Network errors leave study sessions uninterrupted. */
      }
    },
  };
}
module.exports = { createReleaseCheck };
