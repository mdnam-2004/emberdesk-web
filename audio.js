import { playClip } from "./custom-sounds.js";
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
export async function playCue(kind, tones = {}) {
  if (kind === "transition") {
    await playCue("end", tones);
    await new Promise((resolve) =>
      setTimeout(resolve, tones.end === "custom" ? 100 : 540),
    );
    await playCue("start", tones);
    return;
  }
  const voice = tones[kind] || "classic";
  if (voice === "custom") {
    try {
      await playClip(kind);
      return;
    } catch {
      /* Use the built-in chime when playback is unavailable. */
    }
  }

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
      osc.type = voice === "wood" ? "triangle" : "sine";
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
  const pair = {
    bell: [659.25, 987.77],
    wood: [261.63, 392],
    soft: [392, 493.88],
  }[voice] ?? [523.25, 784];
  melody(kind === "end" ? [...pair].reverse() : pair, 0.02);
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
