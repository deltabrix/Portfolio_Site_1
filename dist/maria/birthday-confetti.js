// A short paper shower from the opened letter. Positions and speeds are in CSS pixels.
window.BirthdayConfetti = (() => {
  'use strict';
  const paper = [
    ['#e58b78', '#b65d59'], ['#e7bd6d', '#bb874c'], ['#f8e4b8', '#cca976'],
    ['#85b6ac', '#51887f'], ['#a89dbb', '#817891'], ['#efd3d2', '#c69ca1'],
  ];
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const random = (min, max) => min + Math.random() * (max - min);
  let active = null;

  function stop() {
    if (!active) return;
    const {canvas, ctx, frame} = active;
    cancelAnimationFrame(frame);
    window.removeEventListener('resize', resize);
    motion.removeEventListener('change', preferenceChanged);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    active = null;
  }

  function preferenceChanged(event) {
    if (event.matches) stop();
  }

  function resize() {
    const {canvas, card} = active;
    const screen = canvas.getBoundingClientRect();
    if (screen.width < 1 || screen.height < 1) {
      stop();
      return;
    }
    const density = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(2200000 / (screen.width * screen.height)));
    canvas.width = Math.round(screen.width * density);
    canvas.height = Math.round(screen.height * density);
    const box = card.getBoundingClientRect();
    Object.assign(active, {
      density, width: screen.width, height: screen.height,
      x: box.left - screen.left + box.width / 2,
      y: box.top - screen.top + Math.min(60, box.height * .13),
      span: box.width,
    });
  }

  function draw(time) {
    const shot = active;
    if (!shot) return;
    if (shot.startTime === null) shot.startTime = time;
    const elapsed = (time - shot.startTime) / 1000;
    const {ctx, canvas, density} = shot;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let stillFalling = false;
    for (const p of shot.pieces) {
      const t = elapsed - p.delay;
      if (t >= p.life) continue;
      stillFalling = true;
      if (t < 0) continue;
      const reach = (1 - Math.exp(-1.38 * t)) / 1.38;
      const originX = shot.x + p.offset * shot.span;
      const edge = p.side < 0 ? originX : shot.width - originX;
      const x = originX + p.side * p.kick * Math.max(65, edge) * reach +
        p.sway * Math.sin(t * p.wobble) * Math.min(1, t);
      const y = shot.y + p.rise * reach + p.fall * (t - reach);
      if (x < -16 || x > shot.width + 16 || y < -16 || y > shot.height + 16) continue;
      const angle = p.angle + p.spin * t;
      const cos = Math.cos(angle) * density, sin = Math.sin(angle) * density;
      ctx.setTransform(cos, sin, -sin, cos, x * density, y * density);
      const turn = Math.cos(p.phase + t * p.wobble);
      ctx.globalAlpha = Math.max(0, Math.min(1, (p.life - t) / .65));
      ctx.fillStyle = p.color[turn >= 0 ? 0 : 1];
      const w = p.width * (.14 + .86 * Math.abs(turn)), h = p.height;
      if (p.ribbon) {
        // A curled strip shows both the narrowing edge and its returning bend.
        const curl = p.width * turn;
        ctx.beginPath();
        ctx.moveTo(-w * .2, -h);
        ctx.bezierCurveTo(curl, -h * .4, -curl, h * .2, w * .1, h);
        ctx.lineTo(w * .52, h * .85);
        ctx.bezierCurveTo(-curl + w * .5, h * .2, curl + w * .5, -h * .4, w * .3, -h);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillRect(-w / 2, -h / 2, w, h);
      }
    }
    if (stillFalling) shot.frame = requestAnimationFrame(draw);
    else stop();
  }

  function start(canvas) {
    stop();
    if (!canvas || motion.matches) return;
    const card = canvas.closest('dialog')?.querySelector('.birthday-card') ||
      document.querySelector('#birthday-letter .birthday-card');
    const ctx = canvas.getContext('2d');
    if (!card || !ctx) return;
    active = {canvas, ctx, card, pieces: [], frame: 0, startTime: null};
    resize();
    if (!active) return;
    const count = Math.round(Math.min(84, Math.max(46, active.width / 12)));
    const power = Math.max(.8, Math.min(1.22, active.span / 430));
    for (let i = 0; i < count; i++) {
      const side = i % 2 ? 1 : -1;
      const ribbon = i % 7 === 0;
      active.pieces.push({
        side, ribbon, offset: side * random(.15, .33), kick: random(.32, 1.55),
        rise: -random(160, 370) * power, fall: random(135, 220) * power,
        delay: i % 6 ? random(0, .1) : random(.12, .3), life: random(2.45, 4.4),
        width: ribbon ? random(4, 8) : random(3, 6), height: ribbon ? random(5, 9) : random(4, 9),
        sway: random(3, 16), wobble: random(3.5, 8), phase: random(0, Math.PI * 2),
        angle: random(-Math.PI, Math.PI), spin: random(-3.6, 3.6),
        color: paper[i % paper.length],
      });
    }
    window.addEventListener('resize', resize);
    motion.addEventListener('change', preferenceChanged);
    active.frame = requestAnimationFrame(draw);
  }
  return {start, stop};
})();
