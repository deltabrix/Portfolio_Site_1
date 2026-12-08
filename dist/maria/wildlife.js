// A few neighbours in the blue. Anatomical paths stay in animal coordinates;
// their fixed course stations move on a separate plane from Maria and her food.
const JourneyWildlife = (() => {
  'use strict';

  const tau = Math.PI * 2;
  const circuit = 18400;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const ink = {
    orca: '#2e7382', orcaLight: '#3b7d8c', orcaFin: '#2b6b7a',
    orcaWhite: '#a1cdc1', orcaBelly: '#7eb5ae', orcaSaddle: '#6aabad',
    whale: '#488b93', whaleShade: '#367e8b', whaleLight: '#81b4af',
    whaleJaw: '#3e808c', whaleEye: '#2e6373',
    ray: '#38848d', rayBack: '#4a969a', rayShade: '#2b7b88',
    rayMark: '#8cbab0', rayLip: '#7aafa7',
  };
  const shapes = {};
  function shape(c, colour, path) {
    const p = shapes[path] || (shapes[path] = new Path2D(path));
    c.fillStyle = colour;
    c.fill(p);
  }
  function oval(c, x, y, rx, ry, angle, colour) {
    c.beginPath(); c.ellipse(x,y,rx,ry,angle,0,tau);
    c.fillStyle = colour; c.fill();
  }

  // Broadside orca, facing left. Saddle, post-ocular patch and ventral field
  // are three separate markings; neither the cheek nor the whole back is white.
  function orca(c, time) {
    const stroke = Math.sin(time * 1.65);
    const lag = Math.sin(time * 1.65 - .52);
    const stem = 4.4 * stroke, fluke = 7.8 * lag;
    c.rotate(-.035 + .024 * Math.sin(time * .78));
    // The far and near pectorals have different shapes in this oblique view.
    shape(c, ink.orcaLight, 'M-31 7 Q-29 14 -20 21 Q-14 26 -10 25 Q-13 19 -13 11 Z');
    c.beginPath();
    c.moveTo(-84,1);
    c.bezierCurveTo(-84,-6,-79,-10,-70,-14);
    c.bezierCurveTo(-56,-22,-40,-25,-23,-25);
    c.bezierCurveTo(-15,-25,-12,-27,-9,-34);
    c.bezierCurveTo(-6,-42,-3,-52,3,-57);
    c.bezierCurveTo(5,-58,4,-52,4,-48);
    c.bezierCurveTo(2,-37,5,-28,13,-23);
    c.bezierCurveTo(32,-19,44,-9,61,-6+stem*.35);
    c.quadraticCurveTo(73,-3+stem*.7,79,-4+stem);
    c.quadraticCurveTo(89,-13+fluke,101,-12+fluke);
    c.quadraticCurveTo(95,-4+fluke,87,-.5+stem);
    c.quadraticCurveTo(94,5+fluke,99,11+fluke);
    c.quadraticCurveTo(87,8+fluke,78,3+stem);
    c.bezierCurveTo(59,5+stem*.4,44,8,28,11);
    c.bezierCurveTo(11,15,-10,19,-32,17);
    c.bezierCurveTo(-51,16,-71,12,-82,5);
    c.quadraticCurveTo(-85,3,-84,1);c.closePath();
    c.fillStyle=ink.orca;c.fill();
    shape(c,ink.orcaBelly,'M-83 3 C-74 5 -67 5 -58 8 Q-40 13 -27 11 Q-11 9 1 5 Q13 .5 20 -6 Q23 -8 23 -3 Q21 2 16 6 Q23 9 35 9 Q7 17 -15 17.6 C-40 19 -68 12 -82 5 Z');
    shape(c,ink.orcaWhite,'M-60 -7 C-54 -12 -49 -15 -42 -14 C-39 -13 -42 -9 -47 -6 Q-54 -2 -62 -2 Q-64 -3 -60 -7 Z');
    shape(c,ink.orcaSaddle,'M8 -23 Q15 -22 21 -21 Q32 -18 38 -14 C32 -15 28 -14 25 -9 C22 -12 20 -16 17 -17 Q12 -20 8 -23 Z');
    shape(c,ink.orcaFin,'M-34 8 C-31 13 -28 23 -20 31 Q-15 37 -10 36 Q-9 32 -13 25 C-15 18 -16 12 -14 8 Q-23 7 -34 8 Z');
    oval(c,-66,-.5,1.25,.8,-.25,'#286473');
    c.beginPath();c.moveTo(-81,3);c.quadraticCurveTo(-74,4.3,-68,3.7);
    c.strokeStyle=ink.orcaLight;c.lineWidth=.85;c.stroke();
  }

  // The sperm whale's head has a nearly vertical front and an underslung,
  // narrow jaw. The eye and paddle sit well behind the nose.
  function spermWhale(c,time) {
    const beat=Math.sin(time*1.22),tip=Math.sin(time*1.22-.68);
    const stem=4.2*beat,fluke=9*tip;
    c.rotate(.025+.019*Math.sin(time*.56));
    c.beginPath();
    c.moveTo(-99,-11);
    c.quadraticCurveTo(-100,-21,-92,-24);
    c.bezierCurveTo(-78,-30,-52,-29,-35,-27);
    c.bezierCurveTo(-17,-26,-2,-23,15,-20);
    c.bezierCurveTo(24,-20,29,-19,34,-23);
    c.quadraticCurveTo(37,-26,40,-23);
    c.quadraticCurveTo(45,-18,49,-18);
    c.quadraticCurveTo(52,-18,54,-19.3);
    c.quadraticCurveTo(59,-15.5,62,-15);
    c.quadraticCurveTo(65,-16.3,67,-15.7);
    c.bezierCurveTo(75,-11,83,-5+stem*.30,90,-3+stem*.65);
    c.quadraticCurveTo(97,0+stem,102,-1.5+stem);
    c.quadraticCurveTo(111,-10+fluke,121,-9.2+fluke);
    c.quadraticCurveTo(118,-3+fluke,109,1+stem);
    c.quadraticCurveTo(118,6+fluke,123,13+fluke);
    c.quadraticCurveTo(110,9.7+fluke,102,5.2+stem);
    c.bezierCurveTo(81,5+stem*.3,69,6.7,54,9);
    c.bezierCurveTo(31,13,10,18,-11,19);
    c.bezierCurveTo(-27,20,-39,17,-48,12);
    c.bezierCurveTo(-62,12,-78,11,-92,8.7);
    c.quadraticCurveTo(-98,7.5,-98,5.4);
    c.quadraticCurveTo(-95,4.5,-90,4.5);
    c.quadraticCurveTo(-99,3.8,-99,1.1);c.closePath();
    c.fillStyle=ink.whale;c.fill();
    shape(c,ink.whaleShade,'M-97 5.4 Q-70 7 -50 5.8 Q-38 13 -24 14 C1 17 37 9 65 7 Q26 18 -10 19 Q-35 20 -48 12 Q-72 12 -91 8.8 Q-97 8 -97 5.4 Z');
    shape(c,ink.whaleLight,'M-95 -18 Q-89 -24 -69 -25.2 Q-56 -26.2 -45 -25.7 Q-66 -28.1 -86 -25 Q-95 -23 -95 -18 Z');
    shape(c,ink.whaleShade,'M-41 9 Q-37 19 -30 24 Q-25 29 -20 28 Q-23 21 -24 16 Q-25 11 -29 9 Z');
    c.beginPath();c.moveTo(-97,5.1);c.bezierCurveTo(-83,6.3,-64,8,-52,5.7);
    c.strokeStyle=ink.whaleJaw;c.lineWidth=1.15;c.lineCap='round';c.stroke();
    oval(c,-48,3,1.7,1.18,0,ink.whaleEye);
    oval(c,-48.5,2.7,.63,.42,0,ink.whaleLight);
  }

  // Oblique dorsal view of a reef manta. Its cephalic lobes flank the broad
  // terminal mouth. Each flexible pectoral wave lags from shoulder to tip.
  function manta(c,time) {
    const beat=time*1.52,wing=Math.sin(beat),lag=Math.sin(beat-.65);
    const upper=-48-10*wing, lower=50+11*wing;
    const upperX=19+6*lag,lowerX=11-5*lag;
    c.rotate(-.14+.046*Math.sin(time*.59));
    // The long whip is a tapered filled shape and remains attached to the disc.
    c.beginPath();c.moveTo(18,-1);
    c.bezierCurveTo(44,-3,66,5+3*lag,87,2+4*Math.sin(beat-.9));
    c.bezierCurveTo(65,7+3*lag,43,0,18,2.6);c.closePath();c.fillStyle=ink.rayShade;c.fill();
    c.beginPath();
    c.moveTo(-26,-4);
    c.bezierCurveTo(-27,-10,-24,-16,-17,-22);
    c.bezierCurveTo(-7,-31,5,upper+7,upperX,upper);
    c.quadraticCurveTo(upperX+3,upper-1,upperX+1.4,upper+2);
    c.bezierCurveTo(upperX-3,upper+8,7,-23,7,-17);
    c.quadraticCurveTo(13,-8,24,-3);c.quadraticCurveTo(26,-1,21,2);
    c.quadraticCurveTo(13,8,10,13);
    c.bezierCurveTo(8,22,lowerX+4,lower-8,lowerX+1,lower-1);
    c.quadraticCurveTo(lowerX,lower+3,lowerX-2,lower);
    c.bezierCurveTo(-3,lower-13,-17,31,-24,19);
    c.quadraticCurveTo(-29,12,-27,5);c.closePath();c.fillStyle=ink.ray;c.fill();
    c.beginPath();c.moveTo(-26,-4);c.quadraticCurveTo(-27,-16,-15,-23);
    c.quadraticCurveTo(3,upper+6,upperX,upper);
    c.bezierCurveTo(8,upper+16,-1,-26,-1,-18);
    c.quadraticCurveTo(6,-8,18,-2);c.quadraticCurveTo(0,-5,-18,0);
    c.closePath();c.fillStyle=ink.rayBack;c.fill();
    c.beginPath();c.moveTo(-25,7);c.bezierCurveTo(-18,21,-5,lower-15,lowerX,lower);
    c.quadraticCurveTo(lowerX-4,lower-16,0,26);c.quadraticCurveTo(-5,17,-7,10);
    c.quadraticCurveTo(-18,7,-25,7);c.fillStyle=ink.rayShade;c.fill();
    shape(c,ink.rayMark,'M-20 -13 Q-14 -20 -7 -20 Q-13 -16 -12 -11 Q-10 -7 -5 -4 Q-14 -5 -20 -13 Z');
    shape(c,ink.rayMark,'M-21 12 Q-17 20 -10 23 Q-12 17 -10 14 Q-9 10 -5 6 Q-14 7 -21 12 Z');
    shape(c,ink.ray,'M-23 -11 Q-29 -10 -31 -6 Q-33 -1 -31 5 Q-30 9 -25 11 Q-18 10 -15 4 L-14 -4 Z');
    shape(c,ink.rayShade,'M-18 -8 C-25 -12 -30 -12 -35 -10 Q-41 -8 -40 -4 Q-37 -2 -34 -4 Q-33 -7 -28 -6 L-22 -2 Z');
    shape(c,ink.ray,'M-19 5 C-27 11 -35 12 -41 8 Q-44 4 -40 2 Q-39 2 -38 5 Q-35 7 -30 4 Q-25 0 -19 0 Z');
    shape(c,ink.rayLip,'M-35 -8 Q-38 -9 -39 -5 Q-38 -4 -36 -5 Z M-40 3 Q-42 5 -39 7 Q-38 8 -36 8 Q-39 5 -40 3 Z');
    oval(c,-25,-7,1.15,.86,-.34,ink.rayShade);
  }

  const route = [
    { station: 0, plane: .175, depth: 42, visible: [100, 335, 1030, 1360],
      name: 'orca', width: 291, span: 185, beat: 1.65, phase: 0, alpha: .91, paint: orca },
    { station: 1830, plane: .225, depth: 20, visible: [-250, -80, 495, 770],
      name: 'manta', width: 154, span: 132, beat: 1.52, phase: 9.8, alpha: .87, paint: manta },
    { station: 3980, plane: .137, depth: 38, visible: [635, 930, 1590, 1850],
      name: 'sperm-whale', width: 374, span: 222, beat: 1.22, phase: 18.4, alpha: .90, paint: spermWhale },
  ];

  function fade(from, to, value) {
    const t = clamp((value - from) / (to - from), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function draw(c, s, surface) {
    const cameraDepth = s.height * .5 - surface;
    const portraitWidth = s.actorViewportWidth ?? s.width;
    const size = clamp(.69 + portraitWidth * .00029, .79, 1.08) * (s.actorScale ?? 1);
    for (const animal of route) {
      // The water column obscures creatures a long way above or below the
      // swimmer. This changes their visibility, independent of how big they are.
      const [enter, clear, leave, hidden] = animal.visible;
      const visibility = fade(enter, clear, cameraDepth) * (1 - fade(leave, hidden, cameraDepth));
      if (visibility <= 0) continue;
      const length = animal.width * size, scale = length / animal.span;
      const anchor = s.width * .55, margin = length * .78 + 14;
      const projectedTravel = (s.travel - animal.station) * animal.plane;
      const spacing = circuit * animal.plane;
      const first = Math.ceil((projectedTravel - anchor - margin) / spacing);
      const last = Math.floor((projectedTravel + s.width - anchor + margin) / spacing);
      // Cull on true projected bounds, including the flukes. The next lap
      // enters continuously even on a very wide monitor.
      for (let lap = first; lap <= last; lap++) {
        const t = s.time * .77 + animal.phase + lap * 1.43;
        const x = anchor + lap * spacing - projectedTravel + 11 * Math.sin(t * .18);
        const y = JourneyEnvironment.waterPlaneY(s, surface, animal.depth, animal.plane)
          + 7 * Math.sin(t * .21);
        if (y + length * .55 < 0 || y - length * .55 > s.height) continue;
        c.save();
        c.translate(x, y);
        c.scale(animal.paint === spermWhale ? -scale : scale, scale);
        c.globalAlpha *= animal.alpha * visibility;
        if (animal.art.sheet) {
          c.rotate(bodyTilt(animal, t));
          c.drawImage(paintedPose(animal.art, t, animal.beat), ...animal.art.rect);
        } else {
          animal.paint(c, t);
        }
        c.restore();
      }
    }
  }

  const visitors = [
    { name: 'manta', paint: manta, span: 132, box: [-59, -78, 160, 156], plane: 1.13,
      widthFraction: .83, minWidth: 280, maxWidth: 410, softness: 1.7, beat: 1.52 },
    { name: 'sperm-whale', paint: spermWhale, span: 222, box: [-114, -48, 255, 99], plane: 1.09,
      widthFraction: 1.34, minWidth: 490, maxWidth: 730, softness: 1.9, beat: 1.22 },
  ];

  const cellDensity = 2.5;
  // Older browsers that cannot prepare an ImageBitmap may defer rasterization
  // until the first canvas draw. Warm those sheets in separate idle turns.
  let warmup = Promise.resolve();
  function warmSheet(animal) {
    return new Promise(resolve => {
      const prepare = () => {
        if (!animal.sheetUsed) {
          const tile = document.createElement('canvas');
          const w = tile.width = animal.cellWidth, h = tile.height = animal.cellHeight;
          const ctx = tile.getContext('2d');
          ctx.drawImage(animal.sheet, 0, 0, w, h, 0, 0, w, h);
          // A privacy setting may disable the optional readback.
          try { ctx.getImageData(0, 0, 1, 1); } catch {}
          tile.width = tile.height = 1;
        }
        resolve();
      };
      if (typeof requestIdleCallback === 'function') requestIdleCallback(prepare);
      else setTimeout(prepare, 48);
    });
  }
  // Crops in animal-local coordinates. Motion, camera projection and the
  // foreground journey use their original pivots and encounter bounds.
  const paintedBounds = {
    orca: [-91, -40, 198, 73],
    manta: [-63, -42, 168, 70],
    'sperm-whale': [-110, -31, 244, 67],
  };

  function loadPaintedAtlas(name, near) {
    const art = {rect: paintedBounds[name]};
    const image = new Image();
    image.decoding = 'async';
    image.fetchPriority = name === 'orca' && !near ? 'auto' : 'low';
    art.ready = new Promise(resolve => {
      image.onload = async () => {
        // A single sheet contains sixteen individually posed watercolours.
        art.cellWidth = image.naturalWidth / 4;
        art.cellHeight = image.naturalHeight / 4;
        if (typeof createImageBitmap === 'function') {
          try {
            art.sheet = await createImageBitmap(image);
          } catch { /* Reuse the decoded image in browsers without bitmap support. */ }
        }
        if (!art.sheet) {
          art.sheet = image;
          warmup = warmup.then(() => warmSheet(art));
        }
        resolve();
      };
      image.onerror = resolve;
    });
    image.src = 'art/play/visitors/giant-' + name + (near ? '-near' : '') + '.webp';
    return art;
  }

  for (const animal of route) animal.art = loadPaintedAtlas(animal.name, false);
  for (const animal of visitors) {
    animal.art = loadPaintedAtlas(animal.name, true);
    animal.cellWidth = Math.ceil(animal.box[2] * cellDensity);
    animal.cellHeight = Math.ceil(animal.box[3] * cellDensity);
  }

  function bodyTilt(animal, t) {
    if (animal.name === 'orca') return .024 * Math.sin(t * .78);
    return animal.name === 'manta' ? .046 * Math.sin(t * .59) : .019 * Math.sin(t * .56);
  }

  function paintedPose(art, time, beat) {
    const tick = Math.floor(time * 30);
    if (art.tick === tick) return art.pose;
    if (!art.pose) {
      art.pose = document.createElement('canvas');
      art.pose.width = art.cellWidth;
      art.pose.height = art.cellHeight;
      art.mixer = art.pose.getContext('2d');
      art.sheetUsed = true;
    }
    art.tick = tick;
    const phase = ((tick / 30 * beat / tau * 16) % 16 + 16) % 16;
    const frame = Math.floor(phase), weight = Math.round((phase - frame) * 255);
    const w = art.cellWidth, h = art.cellHeight, c = art.mixer;
    c.globalCompositeOperation = 'copy';
    c.globalAlpha = (255 - weight) / 255;
    c.drawImage(art.sheet, (frame % 4) * w, Math.floor(frame / 4) * h, w, h, 0, 0, w, h);
    if (weight) {
      const next = (frame + 1) % 16;
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = weight / 255;
      c.drawImage(art.sheet, (next % 4) * w, Math.floor(next / 4) * h, w, h, 0, 0, w, h);
    }
    return art.pose;
  }

  // If an image is delayed or unavailable, paint just the two adjacent poses.
  // This uses the same sampling grid as the sheets, including on mobile WebKit.
  const outline = document.createElement('canvas');
  const spareCels = [document.createElement('canvas'), document.createElement('canvas')];
  const spareKeys = [-1, -1];
  let spareAnimal;
  function fallbackCel(animal, index) {
    if (animal !== spareAnimal) {
      spareKeys.fill(-1);
      spareAnimal = animal;
    }
    const slot = index % 2, cell = spareCels[slot];
    if (spareKeys[slot] === index) return cell;
    const w = animal.cellWidth, h = animal.cellHeight;
    outline.width = cell.width = w;
    outline.height = cell.height = h;
    const brush = outline.getContext('2d');
    const t = index * tau / (16 * animal.beat);
    brush.setTransform(cellDensity, 0, 0, cellDensity, -animal.box[0] * cellDensity, -animal.box[1] * cellDensity);
    brush.rotate(-bodyTilt(animal, t));
    animal.paint(brush, t);
    const c = cell.getContext('2d');
    c.shadowColor = '#000';
    c.shadowBlur = 2 * animal.softness * cellDensity;
    c.shadowOffsetX = w + 1;
    c.drawImage(outline, -w - 1, 0);
    c.shadowColor = 'transparent';
    c.globalCompositeOperation = 'source-in';
    const shade = c.createLinearGradient(0, h * .10, w * .08, h * .94);
    shade.addColorStop(0, '#234955');
    shade.addColorStop(.57, '#173845');
    shade.addColorStop(1, '#102937');
    c.fillStyle = shade;
    c.fillRect(0, 0, w, h);
    spareKeys[slot] = index;
    return cell;
  }

  const poseBuffer = document.createElement('canvas');
  const mixer = poseBuffer.getContext('2d');
  let lastVisitor, lastTick = -1;
  function fallbackPose(animal, age) {
    const tick = Math.floor(age * 30);
    if (animal === lastVisitor && tick === lastTick) return poseBuffer;
    if (animal !== lastVisitor) {
      poseBuffer.width = animal.cellWidth;
      poseBuffer.height = animal.cellHeight;
    }
    lastVisitor = animal;
    lastTick = tick;
    const phase = (tick / 30 * .83 * animal.beat / tau * 16) % 16;
    const index = Math.floor(phase), weight = Math.round((phase - index) * 255);
    mixer.globalCompositeOperation = 'copy';
    mixer.globalAlpha = (255 - weight) / 255;
    mixer.drawImage(fallbackCel(animal, index), 0, 0);
    if (weight) {
      mixer.globalCompositeOperation = 'lighter';
      mixer.globalAlpha = weight / 255;
      mixer.drawImage(fallbackCel(animal, (index + 1) % 16), 0, 0);
    }
    return poseBuffer;
  }

  function visitorScale(animal, s) {
    const portraitWidth = s.actorViewportWidth ?? s.width;
    const length = clamp(portraitWidth * animal.widthFraction, animal.minWidth, animal.maxWidth);
    return length * (s.actorScale ?? 1) / animal.span;
  }

  function visitorMinDepth(animal, s, size) {
    const [, top, width] = animal.box;
    const upperExtent = (-top + width * .05) * size;
    // Reserve room for tilt, vertical drift and the strongest foreground
    // parallax that can occur while the surface is still on screen.
    const parallax = (s.height * .5 + 18) * (animal.plane - 1);
    return (96 + 7 + upperExtent + parallax) / animal.plane;
  }

  let nextVisit = 5.6, visits = 0, previousTime = 0, passing = null;

  function foreground(c, s, surface) {
    if (s.time < previousTime) {
      nextVisit = 5.6;
      visits = 0;
      passing = null;
    }
    previousTime = s.time;
    if (s.mode === 'opening' || s.mode === 'intro') return;
    const cameraDepth = s.height * .5 - surface;
    if (!passing && s.time >= nextVisit && Math.min(cameraDepth, -s.altitude) > 240) {
      const animal = visitors[visits % visitors.length];
      const size = visitorScale(animal, s);
      const ownSpeed = animal.paint === manta ? 24 : 15;
      const lead = s.width * .65 - animal.box[0] * size + 18;
      const speed = s.travelSpeed || clamp(s.travel / Math.max(1, s.time), 110, 680);
      const crossingTime = lead / (speed * animal.plane + ownSpeed);
      // Choose a course before entering the frame, then swim independently.
      // A player who changes direction can pass either above or below it.
      const depth = clamp(-s.altitude - (s.velocity || 0) * crossingTime * .8 + 19, visitorMinDepth(animal, s, size), 1480);
      passing = {animal, depth, ownSpeed, travel: s.travel, time: s.time, span: 0, adjustment: 0};
      nextVisit = s.time + (visits % 2 ? 23 : 18.8);
      visits++;
    }
    if (!passing) return;
    const pass = passing, animal = pass.animal;
    const age = s.time - pass.time;
    const size = visitorScale(animal, s);
    const [left, top, w, h] = animal.box;
    const width = w * size, height = h * size;
    // The whole pass runs from 18 units beyond the right edge to 3 beyond
    // the left. On resize, carry its completed fraction into the new span.
    const span = s.width + width + 21;
    const travelled = (s.travel - pass.travel) * animal.plane + age * pass.ownSpeed;
    if (pass.span && span !== pass.span) {
      pass.adjustment = (travelled + pass.adjustment) * span / pass.span - travelled;
    }
    pass.span = span;
    const x0 = s.width + 18 - travelled - pass.adjustment;
    const x = x0 - left * size;
    const depth = Math.max(pass.depth, visitorMinDepth(animal, s, size));
    const y = JourneyEnvironment.waterPlaneY(s, surface, depth, animal.plane)
      + 7 * Math.sin(age * .59 + (animal.paint === manta ? .3 : 1.7));
    const y0 = y + top * size;
    if (x0 + width < -3) {
      passing = null;
      return;
    }
    if (x0 > s.width || y0 > s.height || y0 + height < 0) return;
    c.save();
    c.translate(x, y);
    c.rotate(bodyTilt(animal, age * .83));
    c.imageSmoothingEnabled = true;
    // Keep one appearance throughout this pass even if a slow connection
    // finishes decoding its sheet while the animal crosses the swimmer.
    pass.painted ??= Boolean(animal.art.sheet);
    if (pass.painted) {
      const rect = animal.art.rect;
      c.scale(size, size);
      c.drawImage(paintedPose(animal.art, age * .83, animal.beat), ...rect);
    } else {
      c.drawImage(fallbackPose(animal, age), left * size, top * size, width, height);
    }
    c.restore();
  }

  const ready = Promise.all([...route, ...visitors].map(animal => animal.art.ready));
  return {ready, draw, foreground};
})();
