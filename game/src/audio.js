// Sound with nothing but the Web Audio API: short beeps and a whistle made
// from oscillators, no audio files and no network. Silent when the browser
// has no audio or the player never interacted.
let context = null;

function audioContext() {
  if (context) return context;
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    context = new AudioContextClass();
  } catch {
    return null;
  }
  return context;
}

function beep(frequency, seconds, kind, gainValue, when = 0) {
  const ctx = audioContext();
  if (!ctx) return;
  try {
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = kind;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(gainValue, ctx.currentTime + when);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + when + seconds);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start(ctx.currentTime + when);
    oscillator.stop(ctx.currentTime + when + seconds);
  } catch {
    // A blocked or missing audio device never stops the game.
  }
}

export function unlockAudio() {
  const ctx = audioContext();
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
}

export function playKick() {
  beep(180, 0.09, 'sine', 0.25);
}

export function playPass() {
  beep(320, 0.07, 'triangle', 0.18);
}

export function playWhistle() {
  beep(2200, 0.18, 'square', 0.12);
  beep(2200, 0.28, 'square', 0.12, 0.22);
}

export function playGoalCheer() {
  beep(523, 0.16, 'triangle', 0.22);
  beep(659, 0.16, 'triangle', 0.22, 0.14);
  beep(784, 0.3, 'triangle', 0.24, 0.28);
  beep(2200, 0.5, 'square', 0.08, 0.1);
}
