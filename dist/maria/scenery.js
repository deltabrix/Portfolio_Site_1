/* Locally hosted paintings, sprites and the small effects drawn over them. */
const JourneyArt = (() => {
  'use strict';
  const art = {};
  const names = ['shell', 'flipper', 'wing', 'cloth/swim-cloth', 'cloth/flight-cloth',
    'hair/swim-base', 'hair/swim-locks', 'hair/flight-base', 'hair/flight-locks'];
  const ready = Promise.all(names.map(name => new Promise((resolve, reject) => {
    const picture = new Image();
    picture.onload = () => { art[name] = picture; resolve(); };
    picture.onerror = () => reject(new Error('Could not load ' + name));
    picture.src = 'art/play/' + name + '.webp';
  }))).then(prepareTurtleJaw);
  const clamp = (n, min, max) => Math.max(min, Math.min(n, max));
  const mix = (a, b, t) => a + (b - a) * t;
  const wrap = (x, period) => ((x % period) + period) % period;
  const ease = t => t * t * (3 - 2 * t);
  const tau = Math.PI * 2;
  function wake(ctx, s, p, surface) {
    if (s.mode === 'intro') return;
    if (p.blend < .9) {
      for (let i = 0; i < 8; i++) {
        const age = wrap(s.time * .88 + i / 8, 1);
        const x = p.x - (83 + 95 * age) * p.size;
        const y = p.y + (21 + 9 * Math.sin(i * 2.4) - 14 * age) * p.size;
        if (y < surface + 1) continue;
        ctx.strokeStyle = 'rgba(224,248,228,' + ((1 - age) * .62) + ')';
        ctx.lineWidth = .85;
        ctx.beginPath();
        ctx.arc(x, y, .8 + age * 2.7, 0, tau);
        ctx.stroke();
      }
    }
    if (s.splashAge >= .52) return;
    const u = s.splashAge / .52;
    ctx.save();
    ctx.globalAlpha = (1 - u) * .85;
    ctx.strokeStyle = '#fff8dc';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    const origin = p.x + s.splashOffset - (s.travel - s.splashTravel);
    surface += JourneyEnvironment.wave(origin, s);
    ctx.ellipse(origin, surface + 1, 5 + 35 * u, 1.4 + 2 * u, 0, 0, tau);
    ctx.stroke();
    for (let i = 0; i < 9; i++) {
      const x = origin + (i - 4) * 12 * u;
      const y = surface - 4 * u * (1 - u) * (12 + (i * 11) % 26);
      ctx.fillStyle = '#fff8df';
      ctx.beginPath();
      ctx.ellipse(x, y, 1.3, 2.6, (i - 4) * .14, 0, tau);
      ctx.fill();
    }
    ctx.restore();
  }

  function pose(s, surface) {
    const cover = s.mode === 'intro';
    const portrait = s.width < s.height;
    const progress = s.mount;
    // Compress before takeoff, follow an arc, then settle gently after contact.
    const arcTime = clamp((progress - .12) / .72, 0, 1);
    const blend = ease(arcTime);
    const anticipation = Math.sin(Math.PI * clamp(progress / .12, 0, 1));
    const landing = Math.sin(Math.PI * clamp((progress - .84) / .16, 0, 1));
    const lift = 4 * arcTime * (1 - arcTime);
    const size = cover ? Math.min(portrait ? 1.03 : 1.44, s.width / 345) : clamp(s.width / 680, .74, 1.12);
    const swimPitch = clamp(-s.velocity * .0014, -.21, .15);
    // Level out by the instant Maria lets go and changes to her flying pose.
    const angle = swimPitch * (1 - ease(Math.min(blend / .36, 1)));
    return {
      x: cover ? s.width * (portrait ? .46 : .65) : s.width * (portrait ? .36 : .34),
      y: (cover ? s.height * (portrait ? .49 : .48) : surface - s.altitude) + Math.sin(s.time * 2.4) * 2 + landing * 3,
      size, angle, blend, lift,
      // Scale the original 82-unit turtle about the two-hand grip at (49,-7.5).
      turtleX: mix(68.5, -44, blend),
      turtleY: mix(5.25, -13.3, blend) - 78 * lift + 4 * anticipation + 1.2 * landing,
      turtleWidth: 123,
      turtleTilt: -.19 * blend - .32 * Math.sin(tau * arcTime),
      wings: s.wings,
    };
  }

  function drawWing(ctx, pose, time, far) {
    if (!art.wing || pose.wings < .012) return;
    ctx.save();
    // Both leading feathers rise from the shoulder blades. The far wing
    // reaches above the shell; the near wing sweeps aft of the turtle's eye.
    const stroke = Math.sin(time * 3.9);
    ctx.translate(far ? -15 : -23, far ? -12 : -6);
    ctx.rotate(far ? 1.23 + .12 * stroke : .52 + .17 * stroke);
    const width = (far ? 81 : 92) * pose.wings;
    const height = width * art.wing.height / art.wing.width *
      (far ? .90 : .80) * (1 + .065 * stroke);
    ctx.globalAlpha = far ? .88 : 1;
    ctx.drawImage(art.wing, -width * .985, -height * .875, width, height);
    ctx.restore();
  }

  // Both sets of 12 cels use the coordinates of the original painted body.
  const poses = {
    swim: { name: 'swim', left: -99, width: 154,
      cloth: {x:12, y:8, width:360, height:320},
      hair: {x:154, y:-22, width:236, height:148} },
    flight: { name: 'flight', left: -132, width: 153,
      cloth: {x:45, y:48, width:408, height:264},
      hair: {x:264, y:0, width:260, height:100} },
  };

  function drawCel(ctx, atlas, frame, rect, left, scale) {
    const cellW = atlas.width / 4, cellH = atlas.height / 3;
    ctx.drawImage(atlas, (frame % 4) * cellW, Math.floor(frame / 4) * cellH, cellW, cellH,
      left + rect.x * scale, -32 + rect.y * scale, rect.width * scale, rect.height * scale);
  }

  function drawMaria(ctx, pose, clothFrame) {
    const body = art['hair/' + pose.name + '-base'];
    const cloth = art['cloth/' + pose.name + '-cloth'];
    if (!body || !cloth) return;
    const scale = pose.width / body.width;
    ctx.drawImage(body, pose.left, -32, pose.width, body.height * scale);
    drawCel(ctx, cloth, clothFrame, pose.cloth, pose.left, scale);
  }

  function drawLocks(ctx, pose, frame) {
    const hair = art['hair/' + pose.name + '-locks'];
    const body = art['hair/' + pose.name + '-base'];
    if (hair && body) drawCel(ctx, hair, frame, pose.hair, pose.left, pose.width / body.width);
  }

  // Source-painting coordinates. The mouth seam runs from the cheek under
  // the eye to the fine hook on the upper beak of the 350 × 215 shell.
  const jawAngles = [0, .08, .16, .24, .32, .40, .48];
  const chewCels = [0, 2, 4, 6, 6, 5, 3, 1, 0, 0, 1, 3, 5, 5, 4, 2, 1, 0, 0, 0];
  const jawBox = { x: 297, y: 58, width: 55, height: 40 };
  const hinge = { x: 306, y: 74.5 };
  let jawlessShell;
  const jaws = [];

  function traceLip(path) {
    path.moveTo(305, 74.5);
    path.bezierCurveTo(310, 74.7, 313.1, 71.6, 317.2, 70.4);
    path.bezierCurveTo(326, 72.5, 332.2, 66.8, 339.6, 65.2);
    path.bezierCurveTo(342.1, 64.6, 343.3, 62.6, 345.3, 64.7);
  }

  function jawCanvas(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }

  function prepareTurtleJaw() {
    const cut = new Path2D();
    traceLip(cut);
    cut.lineTo(350, 64.7);
    cut.lineTo(350, 98);
    cut.lineTo(299, 98);
    cut.bezierCurveTo(299, 83, 304, 76, 305, 74.5);
    cut.closePath();
    jawlessShell = jawCanvas(art.shell.width, art.shell.height);
    const fixed = jawlessShell.getContext('2d');
    fixed.drawImage(art.shell, 0, 0);
    fixed.globalCompositeOperation = 'destination-out';
    fixed.fill(cut);

    const lower = jawCanvas(jawBox.width, jawBox.height);
    const lip = lower.getContext('2d');
    lip.translate(-jawBox.x, -jawBox.y);
    lip.clip(cut);
    lip.drawImage(art.shell, 0, 0);
    for (const angle of jawAngles.slice(1)) {
      const cel = jawCanvas(jawBox.width, jawBox.height);
      const c = cel.getContext('2d');
      c.translate(-jawBox.x, -jawBox.y);
      const drop = Math.sin(angle) * 38;
      // Leave water between the tips. The dark triangular inside of the
      // mouth finishes behind the hook, with a glimpse of the warm tongue.
      const inside = c.createLinearGradient(316, 66, 322, 74 + drop * .6);
      inside.addColorStop(0, '#32251d');
      inside.addColorStop(.57, '#53362c');
      inside.addColorStop(1, '#926749');
      c.fillStyle = inside;
      c.beginPath();
      traceLip(c);
      c.quadraticCurveTo(339, 65.1 + drop * .12, 335, 68.3 + drop * .30);
      c.quadraticCurveTo(332.8, 69.3 + drop * .52, 340.2, 66.7 + drop * .88);
      c.lineTo(340, 69 + drop);
      c.lineTo(303, 82);
      c.closePath();
      c.fill();
      c.fillStyle = '#9a7057';
      c.beginPath();
      c.moveTo(316, 72 + drop * .28);
      c.quadraticCurveTo(328, 68.5 + drop * .52, 338, 67 + drop * .89);
      c.quadraticCurveTo(331, 72 + drop * .96, 316, 74 + drop * .33);
      c.fill();
      c.translate(hinge.x, hinge.y);
      c.rotate(angle);
      c.drawImage(lower, jawBox.x - hinge.x, jawBox.y - hinge.y);
      jaws.push(cel);
    }
  }

  function chewFrame(remaining) {
    if (!(remaining > 0)) return 0;
    return chewCels[clamp(Math.floor((1 - remaining) * chewCels.length), 0, chewCels.length - 1)];
  }

  function turtleAngle(p, s) {
    return p.turtleTilt + (1 - p.blend) * Math.sin(s.time * 3.8) * .045;
  }

  // The beak is at (344,65) on the 350×215 shell painting. Use the same
  // pivot as the painted turtle so kelp is picked up at its mouth on a climb.
  function turtleMouth(p, s) {
    const angle = turtleAngle(p, s);
    const gape = Math.sin(jawAngles[chewFrame(s.bite)]) * 18;
    const x = (344 / 350 - .5) * p.turtleWidth;
    const y = (65 + gape - 215 * .55) / 350 * p.turtleWidth;
    return {x: p.turtleX + x * Math.cos(angle) - y * Math.sin(angle),
      y: p.turtleY + x * Math.sin(angle) + y * Math.cos(angle)};
  }

  function paintActors(ctx, s, p, reducedMotion) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    ctx.scale(p.size, p.size);
    drawWing(ctx, p, s.time, true);
    // Position the shell first so the hands overlap its edge while swimming.
    function drawTurtle() {
      if (!art.shell || !art.flipper) return;
      ctx.save();
      ctx.translate(p.turtleX, p.turtleY);
      ctx.rotate(turtleAngle(p, s));
      const width = p.turtleWidth;
      const height = width * art.shell.height / art.shell.width;
      ctx.translate(-width * .5, -height * .55);
      ctx.scale(width / art.shell.width, height / art.shell.height);
      const jaw = chewFrame(s.bite);
      ctx.drawImage(jaw && jawlessShell ? jawlessShell : art.shell, 0, 0);
      if (jaw && jaws[jaw - 1]) ctx.drawImage(jaws[jaw - 1], jawBox.x, jawBox.y);
      // Rotate the flipper about its own shoulder; the shell keeps its dimensions.
      ctx.translate(238, 109);
      const paddle = Math.sin(s.time * 4.3) * .32 + .08;
      ctx.rotate(mix(paddle, .83, p.blend) + p.lift * .36);
      ctx.drawImage(art.flipper, -238, -109);
      ctx.restore();
    }
    if (p.blend < .48) drawTurtle();
    const frame = reducedMotion ? 2 : Math.floor(wrap(s.clothPhase, 1) * 12);
    const hairFrame = reducedMotion ? 0 : Math.floor(wrap(s.hairPhase, 1) * 12);
    const maria = p.blend < .36 ? poses.swim : poses.flight;
    drawMaria(ctx, maria, frame);
    // On landing the turtle sits in front of the far wing and behind the
    // nearer one throughout the stroke. Its face extends beyond both roots.
    if (p.blend >= .48) drawTurtle();
    // The near tresses stream past the seated turtle, above the coat.
    drawLocks(ctx, maria, hairFrame);
    drawWing(ctx, p, s.time, false);
    ctx.restore();
  }

  const waterActors = document.createElement('canvas');
  const submerged = waterActors.getContext('2d');

  function characters(ctx, s, p, reducedMotion, surface) {
    // The coat, shell and feathers all catch the same water light as they cross
    // a wave. Work in a small buffer at display resolution, only while wet.
    if (surface === undefined || p.y + 98 * p.size < surface - 12) {
      paintActors(ctx, s, p, reducedMotion);
      return;
    }
    // Snap both edges to *display pixels*. A second fractional resample here
    // softens fine features such as the lapel stitches on a small phone.
    const density = ctx.getTransform().a;
    const left = Math.floor((p.x - 175 * p.size) * density) / density;
    const top = Math.floor((p.y - 180 * p.size) * density) / density;
    const pixelsW = Math.ceil(345 * p.size * density);
    const pixelsH = Math.ceil(278 * p.size * density);
    const w = pixelsW / density, h = pixelsH / density;
    if (waterActors.width !== pixelsW || waterActors.height !== pixelsH) {
      waterActors.width = pixelsW;
      waterActors.height = pixelsH;
    }
    submerged.setTransform(1, 0, 0, 1, 0, 0);
    submerged.clearRect(0, 0, pixelsW, pixelsH);
    submerged.save();
    submerged.scale(density, density);
    submerged.translate(-left, -top);
    paintActors(submerged, s, p, reducedMotion);
    submerged.globalCompositeOperation = 'source-atop';
    if (top < surface + 12) submerged.clip(JourneyEnvironment.belowSurface(s, surface, left, left+w, top+h));
    const depth = clamp((p.y - surface) / 350, 0, 1);
    submerged.fillStyle = 'rgba(47,150,158,' + (.075 + depth * .10) + ')';
    submerged.fillRect(left, top, w, h);
    submerged.restore();
    ctx.drawImage(waterActors, left, top, w, h);
  }

  return {ready, wake, pose, characters, turtleMouth};
})();
