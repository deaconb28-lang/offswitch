// Deterministically synthesizes OffSwitch's ambient loops and session chime, then encodes AAC with ffmpeg.
// Usage: node scripts/synthesize-sounds.mjs
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const RATE = 44100;
const LOOP_SECONDS = 40;
const FADE_SECONDS = 4;
const OUT = new URL('../assets/sounds/', import.meta.url).pathname;

function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const onePole = (cutoff) => { const a = Math.exp((-2 * Math.PI * cutoff) / RATE); let y = 0; return (x) => (y = (1 - a) * x + a * y); };

function brown(rand) { let y = 0; return () => { y = (y + (rand() * 2 - 1) * 0.02) * 0.998; return y * 3.5; }; }

function pink(rand) {
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  return () => {
    const w = rand() * 2 - 1;
    b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
    b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
    const out = b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362; b6 = w * 0.115926; return out * 0.11;
  };
}

const generators = {
  rain(rand) {
    const bed = pink(rand); const lp = onePole(3200); const hp = onePole(180); const drop = onePole(2500);
    let dropEnv = 0, dropAmp = 0;
    return (t) => {
      if (rand() < 0.0009) { dropEnv = 1; dropAmp = 0.15 + rand() * 0.35; }
      dropEnv *= 0.9965;
      const d = drop((rand() * 2 - 1) * dropEnv * dropAmp);
      const x = lp(bed()); const shaped = x - hp(x);
      return shaped * (0.85 + 0.15 * Math.sin(t * 0.21)) + d;
    };
  },
  tide(rand) {
    const n = brown(rand); const lp = onePole(600); const swell = onePole(1800);
    return (t) => {
      const wave = Math.pow(0.5 + 0.5 * Math.sin((2 * Math.PI * t) / 10 + 0.6 * Math.sin(t * 0.13)), 2.2);
      const body = lp(n()) * (0.25 + 0.75 * wave);
      const wash = swell(rand() * 2 - 1) * 0.12 * wave * wave;
      return body + wash;
    };
  },
  embers(rand) {
    const rumble = brown(rand); const lp = onePole(260); const crackleLp = onePole(4200);
    let env = 0, amp = 0;
    return () => {
      if (rand() < 0.0016) { env = 1; amp = rand() < 0.08 ? 0.9 : 0.12 + rand() * 0.3; }
      env *= 0.985;
      return lp(rumble()) * 0.6 + crackleLp((rand() * 2 - 1) * env * amp);
    };
  },
  'night-air'(rand) {
    const wind = pink(rand); const lp = onePole(900);
    return (t) => {
      const gust = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * 0.37 + Math.sin(t * 0.11) * 2), 2);
      const chirpGate = Math.sin(2 * Math.PI * 1.8 * t) > 0.6 && Math.sin(2 * Math.PI * 0.22 * t) > -0.2 ? 1 : 0;
      const pulse = Math.max(0, Math.sin(2 * Math.PI * 34 * t));
      const cricket = Math.sin(2 * Math.PI * 4400 * t) * pulse * chirpGate * 0.035;
      return lp(wind()) * gust * 0.9 + cricket;
    };
  },
};

function render(gen, seconds) {
  const out = new Float32Array(Math.round(seconds * RATE));
  for (let i = 0; i < out.length; i++) out[i] = gen(i / RATE);
  return out;
}

function seamless(samples) {
  const loop = LOOP_SECONDS * RATE, fade = FADE_SECONDS * RATE;
  const out = samples.slice(0, loop);
  for (let i = 0; i < fade; i++) {
    const p = i / fade;
    out[i] = samples[i] * Math.sin((p * Math.PI) / 2) + samples[loop + i] * Math.cos((p * Math.PI) / 2);
  }
  return out;
}

function normalize(samples, peak = 0.5) {
  let max = 0; for (const s of samples) max = Math.max(max, Math.abs(s));
  const g = max ? peak / max : 1; return samples.map((s) => s * g);
}

function wav(samples) {
  const buf = Buffer.alloc(44 + samples.length * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + samples.length * 2, 4); buf.write('WAVEfmt ', 8);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(RATE, 24);
  buf.writeUInt32LE(RATE * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36);
  buf.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((s, i) => buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(s * 32767))), 44 + i * 2));
  return buf;
}

function chime() {
  const seconds = 4; const out = new Float32Array(seconds * RATE);
  const partials = [[392, 1], [784, 0.35], [1176, 0.12], [588, 0.2]];
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE; const env = Math.min(1, t / 0.01) * Math.exp(-t * 1.4);
    out[i] = partials.reduce((s, [f, a]) => s + Math.sin(2 * Math.PI * f * t) * a, 0) * env;
  }
  return out;
}

const dir = mkdtempSync(join(tmpdir(), 'offswitch-sounds-'));
try {
  const jobs = Object.entries(generators).map(([id, make], i) => [id, normalize(seamless(render(make(rng(1000 + i)), LOOP_SECONDS + FADE_SECONDS)))]);
  jobs.push(['chime', normalize(chime(), 0.35)]);
  for (const [id, samples] of jobs) {
    const src = join(dir, `${id}.wav`);
    writeFileSync(src, wav(samples));
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', src, '-c:a', 'aac', '-b:a', '96k', join(OUT, `${id}.m4a`)]);
    console.log(`wrote ${id}.m4a`);
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
