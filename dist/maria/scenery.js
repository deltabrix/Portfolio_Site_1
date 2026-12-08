/* Locally hosted paintings, sprites and the small effects drawn over them. */
const JourneyArt = (() => {
  'use strict';
  const art = {};
  const names = ['shell', 'flipper-strokes', 'wing', 'cloth/swim-cloth', 'cloth/flight-cloth',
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
  }

  // Each sheet of water has an attached base, an irregular rim facing the sun,
  // and a few short streaks where the thinning water is beginning to separate.
  const splashSheets = {
    jet: {
      body: new Path2D('M-2 1 C8 -2 17 -13 17 -25 C17 -38 11 -49 17 -61 C21 -70 25 -73 25 -79 C25 -84 21 -86 19 -90 C16 -96 20 -100 25 -99 C36 -97 40 -84 37 -74 C35 -67 34 -63 38 -61 C42 -59 47 -65 49 -71 C51 -78 58 -81 61 -76 C65 -70 59 -65 54 -60 C48 -53 48 -45 54 -43 C60 -41 65 -47 70 -51 C75 -56 82 -53 82 -49 C82 -44 77 -42 72 -39 C65 -34 60 -26 64 -22 C68 -19 76 -23 80 -26 C86 -31 92 -28 91 -24 C90 -20 82 -17 80 -13 C76 -8 79 -5 94 -3 C83 2 62 4 46 4 C23 5 10 4 -2 1 Z M26 -42 C24 -47 24 -52 28 -55 C33 -58 36 -53 34 -47 C33 -43 29 -39 26 -42 Z M46 -18 C44 -21 47 -28 51 -30 C55 -30 55 -26 51 -21 C49 -18 47 -17 46 -18 Z'),
      lip: new Path2D('M18 -60 Q26 -73 27 -78 C27 -84 23 -86 21 -91 Q19 -97 25 -97 M39 -60 Q47 -59 51 -71 Q54 -79 59 -75 M55 -42 C64 -41 72 -56 79 -50 M70 -21 Q77 -23 82 -26'),
      vein: new Path2D('M25 -44 Q24 -52 28 -54 M46 -20 Q46 -25 50 -28'),
    },
    fan: {
      body: new Path2D('M0 1 C10 -3 15 -13 23 -23 C30 -32 41 -43 44 -56 C46 -65 43 -72 43 -77 C42 -84 46 -91 51 -91 C57 -91 61 -83 60 -76 C59 -68 53 -63 56 -59 C59 -54 67 -59 71 -66 C74 -72 79 -74 83 -72 C87 -69 85 -63 80 -58 C77 -54 70 -49 72 -44 C75 -38 84 -45 88 -48 C93 -53 100 -52 101 -47 C102 -43 99 -40 94 -37 C86 -32 83 -28 84 -24 C86 -18 94 -21 100 -25 C105 -28 110 -26 109 -22 C108 -18 101 -16 97 -13 C90 -7 95 -5 105 -3 C92 2 74 4 56 4 C35 4 9 4 0 1 Z M33 -19 C33 -24 39 -32 46 -37 C49 -38 52 -35 48 -29 C44 -22 36 -16 33 -19 Z M63 -21 C64 -27 69 -32 73 -32 C77 -30 71 -23 67 -20 Q63 -17 63 -21 Z'),
      lip: new Path2D('M33 -35 C43 -47 47 -56 46 -68 C46 -74 43 -84 49 -88 Q52 -90 55 -86 M58 -57 Q68 -54 73 -66 Q77 -74 82 -69 M74 -42 Q82 -40 91 -48 Q96 -51 99 -46 M87 -22 Q92 -20 102 -25'),
      vein: new Path2D('M34 -22 Q38 -33 46 -36 M64 -22 Q67 -30 72 -31'),
    },
  };
  // Through a thick fold the sea looks blue-green; its rim catches the low
  // amber light. The transparent holes are real breaks in the sheet.
  const wash = document.createElement('canvas').getContext('2d');
  const sprayWash = wash.createLinearGradient(0,-96,0,4);
  sprayWash.addColorStop(0,'#e6f4dfdc');
  sprayWash.addColorStop(.30,'#9ad3cccf');
  sprayWash.addColorStop(.72,'#64a6acbb');
  sprayWash.addColorStop(1,'#c1e0cdcf');

  // A fixed distribution makes the burst reproducible. The two kinds use
  // different launch angles, speeds and emission times, rather than a radial fan.
  function makeSpray(rising) {
    let seed = rising ? 9323 : 4591;
    function next() {
      seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    const drops = [[], [], []];
    for (let i=0;i<38;i++) {
      const side=next() < (rising ? .58 : .43) ? -1 : 1;
      const tight=rising && side<0;
      const high=next();
      const emission=.018+next()*.115;
      const height=(tight ? 45 : 24) + high*(tight ? 74 : 54);
      const reach=(tight ? 26 : 43)+next()*(tight ? 78 : 112);
      drops[i%3].push({
        side, emission, height, reach, life:.31+height*.0030+next()*.09,
        start:5+next()*15, edge:3+next()*14, width:.78+next()*1.9,
        size:1.04+high*.46, longDrop: i%4===0,
      });
    }
    return drops;
  }
  const risingSpray = makeSpray(true), fallingSpray = makeSpray(false);
  const sprayColour = ['#def9edee','#fff1d2ee','#a5d9d5df'];
  const foamPatches = [-.95,-.81,-.67,-.52,-.32,-.16,.04,.22,.40,.51,.71,.90];

  function splashSheet(c, sheet, sign, elapsed, duration, width, height, opacity) {
    const t=clamp(elapsed/duration,0,1);
    if (t<=0 || t>=1) return;
    const opening = 1-(1-t)*(1-t);
    const rise = 1.43*(1-t)*(1-Math.exp(-10*t));
    const sx=width*(.30+.70*opening)/100, sy=height*rise/100;
    c.save();
    c.globalAlpha*=opacity*(1-t*.54);
    c.transform(sign*sx, 0, -sign*opening*width*.0021, sy, sign*(3+8*opening), 0);
    c.fillStyle=sprayWash;c.fill(sheet.body,'evenodd');
    c.strokeStyle='#ffeac3';c.lineCap='round';
    c.lineWidth=2.35;c.stroke(sheet.lip);
    c.strokeStyle='#d4ede5ae';c.lineWidth=1.6;c.stroke(sheet.vein);
    c.restore();
  }

  // A foamy, broken ellipse that hugs the exact swells on both sides of the
  // contact point. Sampling just the visible arcs keeps the number of strokes low.
  function foamArc(c,s,surface,x,radius,height,from,to) {
    const segments=12;
    for(let k=0;k<=segments;k++) {
      const a=from+(to-from)*k/segments;
      const xx=x+radius*Math.cos(a);
      const yy=surface+JourneyEnvironment.wave(xx,s)+height*Math.sin(a);
      if(k===0)c.moveTo(xx,yy);else c.lineTo(xx,yy);
    }
  }
  function waveRing(c,s,surface,x,t,size,extent) {
    if(t<0 || t>=1)return;
    const expansion=1-(1-t)*(1-t);
    const r=size*(6+extent*expansion),h=size*(1.1+6.1*expansion);
    c.save();c.globalAlpha*=Math.min(1,t*16)*(1-t)*(1-t);
    c.lineCap='round';
    c.beginPath();foamArc(c,s,surface,x,r,h,.09,2.7);
    c.strokeStyle='#799da8c9';c.lineWidth=4.2*size;c.stroke();
    c.beginPath();foamArc(c,s,surface,x,r,h,-2.96,-1.91);
    foamArc(c,s,surface,x,r,h,-1.64,-.42);
    foamArc(c,s,surface,x,r,h,.08,1.1);
    foamArc(c,s,surface,x,r,h,1.35,2.89);
    c.strokeStyle='#fff2ce';c.lineWidth=2.1*size;c.stroke();c.restore();
  }
  function sprayDrops(c,s,surface,x,age,size,groups) {
    for(let group=0;group<groups.length;group++) {
      c.beginPath();
      for(const p of groups[group]) {
        const t=(age-p.emission)/p.life;
        if(t<=0 || t>=1)continue;
        const arc=4*t*(1-t);
        const dx=p.side*(p.start+p.reach*t)+13*t;
        const xx=x+dx*size;
        const yy=surface+JourneyEnvironment.wave(xx,s)-size*(p.edge*(1-t)+p.height*arc);
        const breadth=Math.min(1,t*15)*Math.min(1,(1-t)*13)*p.width*size;
        const length=breadth*(p.size+(p.longDrop?.86:.24)*Math.abs(1-2*t));
        const heading=Math.atan2(4*p.height*(2*t-1)+p.edge,p.side*p.reach+13);
        c.moveTo(xx+length*Math.cos(heading),yy+length*Math.sin(heading));
        c.ellipse(xx,yy,length,breadth,heading,0,tau);
      }
      c.fillStyle=sprayColour[group];c.fill();
    }
  }

  // As each curtain falls, little rafts of froth fan out along its foot. On
  // entry, the rolling water also takes a short-lived pocket of air under it.
  function impactFoam(c,s,surface,x,age,size,exit) {
    const t=age/.66;
    if(t>=1)return;
    const buildup=Math.min(1,age/.075), fade=buildup*(1-t)*(1-t*.45);
    const width=size*(exit ? 62 : 90)*(.28+.72*(1-(1-t)*(1-t)));
    c.save();c.globalAlpha*=fade;
    if(!exit) {
      const roll=Math.sin(t*Math.PI);
      c.beginPath();
      for(let i=0;i<foamPatches.length;i++) {
        const n=foamPatches[i],xx=x+width*n*.67+size*7*t;
        const under=3+(11+(i*7)%22)*(1-Math.abs(n)*.49)*roll;
        const yy=surface+JourneyEnvironment.wave(xx,s)+size*under;
        const r=size*(1.05+(i%4)*.51)*(.64+.58*roll);
        c.moveTo(xx+r,yy);c.arc(xx,yy,r,0,tau);
      }
      c.strokeStyle='#e2f6e3ce';c.lineWidth=1.15*size;c.stroke();
    }
    c.beginPath();
    for(let i=0;i<foamPatches.length;i++) {
      const n=foamPatches[i], xx=x+n*width;
      const yy=surface+JourneyEnvironment.wave(xx,s)+size*(.4+Math.sin(8*n)*1.5);
      const breadth=size*(2.4+((i*7)%6))*(1.04-.42*Math.abs(n));
      const h=size*(1.25+buildup*(1.7-.95*Math.abs(n)));
      c.moveTo(xx-breadth,yy);
      c.quadraticCurveTo(xx-breadth*.65,yy-h,xx-breadth*.10,yy-h*.80);
      c.quadraticCurveTo(xx+breadth*.32,yy-h*1.26,xx+breadth,yy);
      c.quadraticCurveTo(xx+breadth*.18,yy+h*.65,xx-breadth,yy);
    }
    c.fillStyle='#fff2d5';c.fill();c.restore();
  }

  function splash(c,s,p,surface) {
    const age=s.splashAge;
    if (s.mode!=='playing' || !(age>0 && age<1.04)) return;
    const x=p.x+s.splashOffset-(s.travel-s.splashTravel);
    const size=p.size*(.85+.21*s.splashStrength);
    if(x+177*size<0 || x-177*size>s.width)return;
    const y=surface+JourneyEnvironment.wave(x,s);
    const exit=s.air;
    c.save();
    waveRing(c,s,surface,x,age/1.04,size,exit?108:136);
    waveRing(c,s,surface,x,(age-.105)/.73,size,exit?71:86);
    c.save();c.translate(x,y);c.scale(size,size);
    if(exit){
      splashSheet(c,splashSheets.fan,1,age,.41,63,43,.78);
      splashSheet(c,splashSheets.jet,-1,age-.012,.53,79,87,1);
    }else{
      splashSheet(c,splashSheets.fan,-1,age,.46,96,55,.85);
      splashSheet(c,splashSheets.jet,1,age-.014,.48,106,65,.95);
    }
    c.restore();
    impactFoam(c,s,surface,x,age,size,exit);
    sprayDrops(c,s,surface,x,age,size,exit?risingSpray:fallingSpray);
    c.restore();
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
    const size = cover ? Math.min(portrait ? 1.03 : 1.44, s.width / 345)
      : clamp((s.actorViewportWidth ?? s.width) / 680, .74, 1.12) * (s.actorScale ?? 1);
    const swimPitch = clamp(-s.velocity * .0014, -.21, .15);
    // Glide level, then lean into a fast dive as the forward speed carries on.
    const divePitch = clamp((-s.velocity - 96) * .0015, 0, .23);
    const angle = mix(swimPitch, divePitch, ease(Math.min(blend / .36, 1)));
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
      if (!art.shell) return;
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
      // The painted shoulder stays in contact with the shell across the
      // stroke. The pose atlas flexes the flipper farther from its root.
      const strokes = art['flipper-strokes'];
      if (strokes) {
        const paddle = Math.sin(s.time * 4.3) * .32 + .08;
        const sweep = mix(paddle, .83, p.blend) + p.lift * .36;
        const frame = Math.round(clamp((sweep+.24)/1.39,0,1)*35);
        const cellWidth=216, cellHeight=166;
        ctx.drawImage(strokes,(frame%6)*cellWidth,Math.floor(frame/6)*cellHeight,
          cellWidth,cellHeight,86,70,cellWidth,cellHeight);
      }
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

  return {ready, wake, splash, pose, characters, turtleMouth};
})();
