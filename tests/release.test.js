import test from "node:test";
import assert from "node:assert/strict";
import checker from "../desktop/release-check.cjs";
test("offline launch waits for a connection and checks once", async () => {
  let online = false,
    calls = 0,
    notified = 0;
  const releases = checker.createReleaseCheck(
    "1.3.0",
    () => online,
    async () => {
      calls++;
      return "v1.10.0";
    },
    () => notified++,
  );
  await releases.check();
  assert.equal(calls, 0);
  online = true;
  await Promise.all([releases.check(), releases.check()]);
  assert.equal(calls, 1);
  assert.equal(notified, 1);
  assert.ok(releases.available);
});
test("equal, older, malformed, prerelease and failed requests remain quiet", async () => {
  for (const tag of ["v1.3.0", "v1.2.9", "latest", "v2.0.0-beta", null]) {
    const releases = checker.createReleaseCheck(
      "1.3.0",
      () => true,
      async () => {
        if (tag === null) throw Error();
        return tag;
      },
      () => assert.fail(),
    );
    await releases.check();
    assert.equal(releases.available, false);
  }
});
