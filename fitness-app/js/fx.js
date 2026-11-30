// Small celebration effects: confetti burst + a short vibration.
const COLORS = ['#2563EB', '#38BDF8', '#10B981', '#34D399', '#FF5E62', '#FF9F43', '#FBBF24'];

export function confetti() {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const box = document.createElement('div');
  box.className = 'confetti';
  for (let i = 0; i < 90; i++) {
    const c = document.createElement('i');
    c.style.left = `${Math.random() * 100}vw`;
    c.style.background = COLORS[i % COLORS.length];
    c.style.setProperty('--dx', `${Math.random() * 160 - 80}px`);
    c.style.setProperty('--rot', `${Math.random() * 720 - 360}deg`);
    c.style.animationDuration = `${1.6 + Math.random() * 1.4}s`;
    c.style.animationDelay = `${Math.random() * 0.3}s`;
    if (i % 3 === 0) c.style.borderRadius = '50%';
    box.appendChild(c);
  }
  document.body.appendChild(box);
  navigator.vibrate?.([30, 40, 30]);
  setTimeout(() => box.remove(), 3600);
}
