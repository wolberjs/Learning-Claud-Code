const COLORS = ['green', 'red', 'yellow', 'blue'];
const FLASH_ON  = 600;  // ms pad stays lit
const FLASH_OFF = 200;  // ms gap between flashes
const PLAYBACK_DELAY = 800; // ms before sequence plays

const pads      = Object.fromEntries(COLORS.map(c => [c, document.getElementById(c)]));
const levelEl   = document.getElementById('level');
const bestEl    = document.getElementById('best');
const statusEl  = document.getElementById('status');
const startBtn  = document.getElementById('startBtn');

let sequence = [];
let playerIndex = 0;
let accepting = false;
let best = 0;

// ── Helpers ────────────────────────────────────────────────────────────────

function setStatus(msg) { statusEl.textContent = msg; }

function flash(color, duration = FLASH_ON) {
  return new Promise(resolve => {
    pads[color].classList.add('lit');
    setTimeout(() => { pads[color].classList.remove('lit'); resolve(); }, duration);
  });
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

function lockPads(locked) {
  COLORS.forEach(c => { pads[c].disabled = locked; });
  accepting = !locked;
}

// ── Sequence playback ──────────────────────────────────────────────────────

async function playSequence() {
  lockPads(true);
  setStatus('Watch carefully…');
  await sleep(PLAYBACK_DELAY);

  for (const color of sequence) {
    await flash(color);
    await sleep(FLASH_OFF);
  }

  lockPads(false);
  setStatus('Your turn!');
}

// ── Game flow ──────────────────────────────────────────────────────────────

function nextRound() {
  const next = COLORS[Math.floor(Math.random() * COLORS.length)];
  sequence.push(next);
  playerIndex = 0;
  levelEl.textContent = sequence.length;
  playSequence();
}

async function handleWin() {
  lockPads(true);
  if (sequence.length > best) {
    best = sequence.length;
    bestEl.textContent = best;
  }
  setStatus(`✓ Level ${sequence.length} complete!`);
  await sleep(800);
  nextRound();
}

async function handleLoss() {
  lockPads(true);
  // Flash the correct pad so the player sees what they missed
  const correct = sequence[playerIndex];
  setStatus(`✗ Wrong! It was ${correct}.`);
  await flash(correct, 900);
  await sleep(400);
  setStatus('Game over. Press Start to try again.');
  sequence = [];
  levelEl.textContent = '—';
  startBtn.disabled = false;
  startBtn.style.opacity = '1';
}

function startGame() {
  sequence = [];
  playerIndex = 0;
  startBtn.disabled = true;
  startBtn.style.opacity = '0.4';
  nextRound();
}

// ── Input handling ─────────────────────────────────────────────────────────

COLORS.forEach(color => {
  pads[color].addEventListener('click', async () => {
    if (!accepting) return;
    await flash(color, 200);

    if (color !== sequence[playerIndex]) {
      handleLoss();
      return;
    }

    playerIndex++;
    if (playerIndex === sequence.length) {
      handleWin();
    }
  });
});

startBtn.addEventListener('click', startGame);

// Start pads disabled until game begins
lockPads(true);
