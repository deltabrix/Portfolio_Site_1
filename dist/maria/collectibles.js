const JourneyTreats = (() => {
  'use strict';
  const tau = Math.PI * 2;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const pointsPerTreat = 1;
  const driftRatio = .30;
  // Match the icon at the portrait reference scale in every viewport.
  const portraitIconScale = 1.10;
  const sprites = {};
  const bunches = [];
  const glints = [];
  let nextBunch = 0;
  let lastRealm;
  const counts = {kelp: 0, cake: 0};
  const score = () => (counts.kelp + counts.cake) * pointsPerTreat;
  const totalOutput = document.getElementById('score-value');
  const kelpOutput = document.getElementById('kelp-count');
  const cakeOutput = document.getElementById('cake-count');
  const envelope = document.getElementById('birthday-envelope');

  function syncScore() {
    const total = score();
    totalOutput.value = String(total);
    kelpOutput.value = String(counts.kelp);
    cakeOutput.value = String(counts.cake);
    envelope.hidden = total < 100;
  }

  function silhouette(ctx, color, points) {
    ctx.fillStyle = color;
    ctx.beginPath();
    points.forEach(([x,y], i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
    ctx.closePath();
    ctx.fill();
  }

  function makeIcon(kind) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 96;
    const c = canvas.getContext('2d');
    c.translate(48, 48);
    c.scale(2, 2);
    c.lineJoin = c.lineCap = 'round';
    if (kind === 'kelp') {
      // A rolled ribbon of kelp, with one loose, leafy end.
      c.fillStyle = '#488957';
      c.strokeStyle = '#e0e5a3';
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(4, 8);
      c.quadraticCurveTo(12, 1, 19, 8);
      c.quadraticCurveTo(20, 13, 14, 16);
      c.quadraticCurveTo(18, 9, 7, 14);
      c.fill(); c.stroke();
      for (const [stroke, width] of [['#e2e8ae', 7], ['#295f4e', 5.5], ['#89b56c', 2.6]]) {
        c.strokeStyle = stroke;
        c.lineWidth = width;
        c.beginPath();
        for (let i = 0; i <= 60; i++) {
          const u = i / 60, a = u * tau * 1.54 - 2;
          const radius = 1 + 11 * u;
          const x = -2 + radius * Math.cos(a), y = -1 + radius * Math.sin(a);
          if (i === 0) c.moveTo(x,y); else c.lineTo(x,y);
        }
        c.stroke();
      }
    } else {
      // Dark roasted-tea sponge, two cream layers, cocoa glaze and a tea leaf.
      silhouette(c, '#5b3b34', [[-15,-3],[15,-7],[15,9],[-2,15],[-15,9]]);
      silhouette(c, '#301f27', [[-2,2],[15,-5],[15,9],[-2,15]]);
      for (const y of [2,7]) {
        silhouette(c, '#dec495', [[-15,y],[-2,y+4],[15,y-2],[15,y],[-2,y+6],[-15,y+2]]);
      }
      silhouette(c, '#976f58', [[-16,-5],[-8,-13],[16,-6],[-2,2]]);
      silhouette(c, '#4a3031', [[-16,-5],[-8,-11],[15,-6],[-2,0]]);
      c.fillStyle = '#e6c69a';
      for (const [x,y] of [[-8,-7],[-3,-6],[3,-7],[0,-4]]) c.fillRect(x,y,1.4,1.1);
      c.fillStyle = '#aab780';
      c.beginPath();
      c.ellipse(2,-11,5,2.1,-.5,0,tau);
      c.fill();
    }
    return canvas;
  }

  function reset() {
    bunches.length = glints.length = 0;
    counts.kelp = counts.cake = 0;
    envelope.classList.remove('is-read');
    syncScore();
    nextBunch = 0;
    lastRealm = false;
  }

  function spawn(s, pose, speed, first, reachX, margin) {
    const kind = s.air ? 'cake' : 'kelp';
    const rightEdge = s.width - pose.x + margin;
    // Keep the first group close enough to meet the swimmer after the entrance.
    const lead = first ? Math.min(rightEdge, reachX + speed * 1.25) : rightEdge;
    const timeToReach = Math.max(.25, (lead - reachX) / speed);
    const drift = first ? -56 : s.velocity;
    const projected = s.altitude + drift * Math.min(2, timeToReach);
    const height = first ? projected : projected + (Math.random() - .5) * 64;
    const count = first ? 3 : 2 + Math.floor(Math.random() * 3);
    const phase = Math.random() * tau;
    for (let i = 0; i < count; i++) {
      const offset = first ? -12 * i : 10 * Math.sin(i * 1.3);
      bunches.push({
        kind, ahead: lead + i * clamp(speed * .22, 50, 91), phase: phase + i * .7,
        height: s.air ? clamp(height + offset, 42, s.maxAltitude) : clamp(height + offset, s.minAltitude, -38),
      });
    }
  }

  function itemY(item, surface, time) {
    return surface - item.height + 4 * Math.sin(time * 2.2 + item.phase);
  }

  function update(dt, state, pose, surface, travelSpeed, first, onCollect) {
    const speed = travelSpeed * driftRatio;
    const size = portraitIconScale / state.scale;
    const margin = 25 * size;
    nextBunch -= dt;
    if (state.air !== lastRealm) {
      lastRealm = state.air;
      nextBunch = Math.min(nextBunch, .35);
    }
    const mouth = state.air ? {x: 16, y: -8} : JourneyArt.turtleMouth(pose, state);
    const cos = Math.cos(pose.angle), sin = Math.sin(pose.angle);
    const reachX = (mouth.x * cos - mouth.y * sin) * pose.size;
    const reachY = pose.y + (mouth.x * sin + mouth.y * cos) * pose.size;
    if (nextBunch <= 0) {
      spawn(state, pose, speed, first, reachX, margin);
      nextBunch = 3.3 + Math.random() * 1.8;
    }
    for (let i = bunches.length - 1; i >= 0; i--) {
      const item = bunches[i];
      item.ahead -= speed * dt;
      const y = itemY(item, surface, state.time);
      const dx = (item.ahead - reachX) / (29 * pose.size + 14 * size);
      const dy = (y - reachY) / (22 * pose.size + 15 * size);
      if ((item.kind === 'cake') === state.air && dx * dx + dy * dy <= 1) {
        bunches.splice(i, 1);
        counts[item.kind]++;
        if (item.kind === 'kelp') state.bite = 1;
        glints.push({ahead: item.ahead, height: item.height, age: 0});
        syncScore();
        onCollect?.(item.kind);
      } else if (item.ahead < -pose.x - margin) {
        bunches.splice(i, 1);
      }
    }
    for (let i = glints.length - 1; i >= 0; i--) {
      glints[i].age += dt;
      if (glints[i].age > .8) glints.splice(i, 1);
    }
  }

  function draw(ctx, s, pose, surface) {
    const size = portraitIconScale / s.scale;
    const margin = 25 * size;
    for (const item of bunches) {
      const x = pose.x + item.ahead, y = itemY(item, surface, s.time);
      if (x < -margin || x > s.width + margin || y < -margin || y > s.height + margin) continue;
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(.07 * Math.sin(s.time * 2 + item.phase));
      ctx.scale(size, size);
      // A soft glint makes the edible object legible without a circular badge.
      const shine = .5 + .5 * Math.sin(s.time * 2.8 + item.phase);
      ctx.fillStyle = '#fff6cc';
      const twinkle = 1.5 + 2.1 * shine;
      ctx.beginPath();
      ctx.moveTo(15, -13-twinkle);ctx.quadraticCurveTo(15,-13,15+twinkle,-13);
      ctx.quadraticCurveTo(15,-13,15,-13+twinkle);ctx.quadraticCurveTo(15,-13,15-twinkle,-13);
      ctx.quadraticCurveTo(15,-13,15,-13-twinkle);ctx.fill();
      ctx.drawImage(sprites[item.kind], -23,-23,46,46);
      ctx.restore();
    }
    for (const g of glints) {
      const u = g.age / .8, x = pose.x + g.ahead - 22 * u;
      const y = surface - g.height - 23 * u;
      ctx.save();
      ctx.globalAlpha = 1 - u * u;
      ctx.fillStyle = '#fff8ce';
      for (let i = 0; i < 5; i++) {
        const a = i * tau / 5;
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * (5 + 22 * u), y + Math.sin(a) * (5 + 22 * u), 1.5, 0, tau);
        ctx.fill();
      }
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#304b4c';
      ctx.font = 'bold 16px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.strokeText('+1',x,y-8);
      ctx.fillText('+1',x,y-8);
      ctx.restore();
    }
  }

  for (const kind of ['kelp','cake']) {
    sprites[kind] = makeIcon(kind);
    const icon = document.getElementById(kind + '-icon');
    icon.getContext('2d').drawImage(sprites[kind], 10, 10, 76, 76, 0, 0, icon.width, icon.height);
  }
  return {reset, update, draw, counts, score};
})();
