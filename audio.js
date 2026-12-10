// Original two-note signals, generated locally and faded to avoid clicks.
let context;
export function unlockAudio() {
  try {
    context ??= new AudioContext();
    if (context.state === "suspended") context.resume().catch(() => {});
  } catch {
    /* Audio output is optional. */
  }
}
export async function playCue(kind) {
  unlockAudio();
  if (!context) return;
  if (context.state === "suspended") {
    try {
      await context.resume();
    } catch {
      return;
    }
  }
  if (context.state !== "running") return;
  const melody = (frequencies, offset) => {
    frequencies.forEach((f, i) => {
      const start = context.currentTime + offset + i * 0.14;
      const osc = context.createOscillator(),
        gain = context.createGain();
      osc.type = "sine";
      osc.frequency.value = f;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.13, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.32);
      osc.connect(gain);
      gain.connect(context.destination);
      osc.start(start);
      osc.stop(start + 0.33);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
    });
  };
  if (kind === "end" || kind === "transition") melody([784, 523.25], 0.02);
  if (kind === "start" || kind === "transition")
    melody([523.25, 784], kind === "transition" ? 0.56 : 0.02);
}
export function cueFor(before, after) {
  if (!before && after) return "start";
  if (before && !after)
    return ["check", "done"].includes(before.mode) ? null : "end";
  if (!before || !after) return null;
  if (before.index !== after.index || before.mode !== after.mode) {
    if (["check", "done"].includes(after.mode)) return "end";
    if (before.index !== after.index) return "transition";
    if (after.mode === "break" || before.mode === "check") return "start";
    if (before.mode === "break" && after.mode === "paused" && !after.plan)
      return "end";
  }
  return null;
}
