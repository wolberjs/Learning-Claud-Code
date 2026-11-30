// Workout clock for AMRAP (countdown), EMOM (minute rounds) and For Time (count-up with cap).
// 10-second "get ready" countdown, beeps, vibration, and keeps the screen awake while running.
import { openModal, closeModal } from './app.js';
import { esc, fmtSecs } from './util.js';

let audio = null;
let wakeLock = null;

function beep(freq = 880, ms = 150) {
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
    const o = audio.createOscillator();
    const g = audio.createGain();
    o.frequency.value = freq;
    o.connect(g); g.connect(audio.destination);
    g.gain.setValueAtTime(0.25, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + ms / 1000);
    o.start(); o.stop(audio.currentTime + ms / 1000);
  } catch { /* audio unavailable */ }
}

async function keepAwake(on) {
  try {
    if (on && 'wakeLock' in navigator && !wakeLock) wakeLock = await navigator.wakeLock.request('screen');
    if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch { /* not supported */ }
}

const PREP = 10;

// format: 'AMRAP' | 'EMOM' | 'For Time'; stations: EMOM station lines; onFinish(seconds) for For Time
export function openTimer({ format, minutes, title, lines = [], stations = null, onFinish }) {
  const total = minutes * 60;
  let base = -PREP; // seconds on the clock when last started/paused
  let startedAt = 0;
  let running = false;
  let finished = false;
  let lastWhole = null;
  let interval = null;

  const pos = () => (running ? base + (Date.now() - startedAt) / 1000 : base);

  const stop = () => { clearInterval(interval); running = false; keepAwake(false); };
  const close = () => { stop(); closeModal(); };

  function paint() {
    const $c = document.getElementById('t-clock');
    if (!$c) return stop(); // modal was dismissed
    const t = pos();
    const $l = document.getElementById('t-label');
    const $s = document.getElementById('t-sub');
    const $b = document.getElementById('t-toggle');
    $b.textContent = finished ? 'Done' : running ? 'Pause' : t > -PREP ? 'Resume' : 'Start';
    $b.disabled = finished;
    document.querySelector('.timer').classList.toggle('prep', t < 0 && !finished);

    if (t < 0) {
      $l.textContent = 'Get ready';
      $c.textContent = String(Math.ceil(-t));
      $s.textContent = stations ? stations[0] : '';
      return;
    }
    if (format === 'AMRAP') {
      $l.textContent = `AMRAP ${minutes}`;
      $c.textContent = fmtSecs(Math.max(0, total - t));
      $s.textContent = 'remaining';
    } else if (format === 'EMOM') {
      const minute = Math.min(minutes, Math.floor(t / 60) + 1);
      $l.textContent = `Minute ${minute} of ${minutes}`;
      $c.textContent = fmtSecs(Math.max(0, 60 - (t % 60)));
      $s.textContent = stations ? stations[(minute - 1) % stations.length] : '';
    } else {
      $l.textContent = `For time · cap ${minutes}:00`;
      $c.textContent = fmtSecs(Math.min(t, total));
      $s.textContent = '';
    }
    if (finished) { $l.textContent = 'Time!'; }
  }

  function tick() {
    const t = pos();
    const whole = Math.floor(t);
    if (whole !== lastWhole) {
      lastWhole = whole;
      if (t < 0 && whole >= -3) beep(660, 120); // 3-2-1
      if (whole === 0) { beep(1100, 500); navigator.vibrate?.(300); }
      if (format === 'EMOM' && whole > 0 && whole < total) {
        const s = whole % 60;
        if (s === 57 || s === 58 || s === 59) beep(660, 100);
        if (s === 0) { beep(1100, 400); navigator.vibrate?.(250); }
      }
      if (format !== 'For Time' && whole > 0 && total - whole <= 3 && total - whole > 0) beep(660, 100);
    }
    if (t >= total) {
      base = total; finished = true; stop();
      beep(1100, 900); navigator.vibrate?.([300, 150, 300]);
      if (format === 'For Time') onFinish?.(total);
    }
    paint();
  }

  openModal(`
    <div class="sheet-head"><h3>${esc(title)}</h3><button class="icon-btn" data-action="close" aria-label="Close timer">✕</button></div>
    <div class="timer">
      <div class="t-label" id="t-label">Ready</div>
      <div class="t-clock" id="t-clock">${PREP}</div>
      <div class="t-sub" id="t-sub"></div>
    </div>
    ${lines.length ? `<ul class="wod small">${lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>` : ''}
    <div class="timer-btns">
      <button class="btn" data-action="reset">Reset</button>
      <button class="btn primary" id="t-toggle" data-action="toggle">Start</button>
    </div>
    ${format === 'For Time' ? '<button class="btn block good" data-action="finish">Finished — log my time</button>' : ''}
    <p class="muted small center">The screen stays on while the timer runs. Closing this stops the timer.</p>`, {
    close,
    toggle: () => {
      if (finished) return;
      if (running) { base = pos(); stop(); paint(); return; }
      beep(0, 1); // unlock audio on iOS with a user tap
      startedAt = Date.now(); running = true; keepAwake(true);
      clearInterval(interval); interval = setInterval(tick, 100); tick();
    },
    reset: () => { stop(); base = -PREP; finished = false; lastWhole = null; paint(); },
    finish: () => {
      const t = Math.max(0, Math.round(pos()));
      finished = true; base = t; stop();
      onFinish?.(Math.min(t, total));
      close();
    },
  });
  paint();
}
