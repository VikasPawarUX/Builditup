// Paper confetti that flutters down over the scene (ported from Dear Lucia). Drawn on its own canvas.
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const palette = ['#32bd54', '#f3424a', '#ffc91f', '#258ff1', '#a85be8'];
const random = (min, max) => min + Math.random() * (max - min);
let run = 0;

export function stopConfetti(canvas) {
  run++;
  canvas.hidden = true;
}

export function celebrate(canvas, { world = false } = {}) {
  const ctx = canvas.getContext('2d');
  if (reducedMotion.matches || !ctx) return Promise.resolve();
  const id = ++run;
  const width = innerWidth, height = innerHeight;
  const ratio = Math.min(devicePixelRatio, 1.5);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  canvas.hidden = false;

  const count = width < 600 ? 24 : 38;
  const pieces = Array.from({ length: world ? Math.round(count * 1.6) : count }, () => {
    const vertices = Math.floor(random(5, 9));
    const outline = Array.from({ length: vertices }, (_, i) => {
      const angle = (i + random(-.2, .2)) * Math.PI * 2 / vertices;
      const radius = random(.3, .65);
      return [Math.cos(angle) * radius, Math.sin(angle) * radius * .72];
    });
    return {
      x: width * random(.035, .965),
      y: height * random(.035, .72),
      start: random(0, .72),
      life: random(1.45, 1.82),
      speed: random(.047, .092) * height,
      breeze: random(-15, 15),
      sway: random(4, 15),
      phase: random(0, Math.PI * 2),
      flutter: random(1.8, 3.4),
      turn: (Math.random() < .5 ? -1 : 1) * random(1.1, 2.8),
      size: random(12.6, 25.2),
      color: palette[Math.floor(Math.random() * palette.length)],
      opacity: random(.76, .98),
      outline,
    };
  });

  return new Promise(resolve => {
    const start = performance.now();
    const draw = now => {
      if (id !== run) return resolve();
      const elapsed = (now - start) / 1000;
      ctx.clearRect(0, 0, width, height);
      let active = false;
      for (const p of pieces) {
        const age = elapsed - p.start;
        if (age >= p.life) continue;
        active = true;
        if (age < 0) continue;
        const flutter = p.phase + age * p.flutter;
        const x = p.x + p.breeze * age + p.sway * (Math.sin(flutter) - Math.sin(p.phase));
        const y = p.y + p.speed * age + height * .008 * age * age;
        if (y > height + p.size) continue;
        ctx.save();
        ctx.globalAlpha = p.opacity * Math.min(1, age / .24, (p.life - age) / .44);
        ctx.translate(x, y);
        ctx.rotate(p.phase + age * p.turn + .25 * Math.sin(flutter));
        ctx.scale(p.size, p.size * (.28 + .72 * Math.abs(Math.cos(flutter))));
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(p.outline[0][0], p.outline[0][1]);
        for (let i = 1; i < p.outline.length; i++) ctx.lineTo(p.outline[i][0], p.outline[i][1]);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      if (active && !reducedMotion.matches) requestAnimationFrame(draw);
      else { canvas.hidden = true; resolve(); }
    };
    requestAnimationFrame(draw);
  });
}
