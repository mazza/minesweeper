export type SoundName = "open" | "flood" | "flag" | "unflag" | "chord" | "boom" | "win";

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let muted = false;

function context(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  if (!ctx) {
    ctx = new AC({ latencyHint: "interactive" });
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.7;
    master.connect(ctx.destination);
  }
  return ctx;
}

/** Call synchronously inside the gesture that should unlock sound. */
export function unlockAudio() {
  const audio = context();
  if (audio && audio.state === "suspended") void audio.resume();
}

export function syncMute(next: boolean) {
  muted = next;
  const audio = ctx;
  if (!audio || !master) return;
  master.gain.setTargetAtTime(next ? 0 : 0.7, audio.currentTime, 0.02);
}

export function resumeAudio() {
  if (ctx && ctx.state === "suspended") void ctx.resume();
}

function tone(freq: number, when: number, dur: number, type: OscillatorType, gain: number) {
  if (!ctx || !master || muted) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, when);
  amp.gain.setValueAtTime(0.0001, when);
  amp.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), when + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  osc.connect(amp);
  amp.connect(master);
  osc.start(when);
  osc.stop(when + dur + 0.02);
  osc.onended = () => {
    osc.disconnect();
    amp.disconnect();
  };
}

function boom() {
  if (!ctx || !master || muted) return;
  const dur = 0.28;
  const length = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    const env = 1 - i / length;
    data[i] = (Math.random() * 2 - 1) * env * env;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(480, ctx.currentTime);
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0.22, ctx.currentTime);
  src.connect(filter);
  filter.connect(amp);
  amp.connect(master);
  src.start();
  src.onended = () => {
    src.disconnect();
    filter.disconnect();
    amp.disconnect();
  };
}

function playNow(name: SoundName) {
  if (!ctx || !master || muted || ctx.state !== "running") return;
  const t = ctx.currentTime;
  const wobble = 1 + (Math.random() * 2 - 1) * 0.03;
  if (name === "open") tone(620 * wobble, t, 0.05, "sine", 0.035);
  else if (name === "flood") tone(360 * wobble, t, 0.07, "sine", 0.03);
  else if (name === "flag") tone(780 * wobble, t, 0.04, "triangle", 0.03);
  else if (name === "unflag") tone(520 * wobble, t, 0.04, "triangle", 0.025);
  else if (name === "chord") tone(540 * wobble, t, 0.06, "sine", 0.032);
  else if (name === "boom") boom();
  else if (name === "win") {
    tone(523.25, t, 0.16, "sine", 0.04);
    tone(659.25, t + 0.09, 0.16, "sine", 0.04);
    tone(783.99, t + 0.18, 0.22, "sine", 0.042);
  }
}

export function playSound(name: SoundName) {
  const audio = context();
  if (!audio || !master || muted) return;
  if (audio.state === "suspended") {
    void audio.resume().then(() => playNow(name));
    return;
  }
  playNow(name);
}
