/* One camera and one wave profile for the painted bank, reflection and reef. */
const JourneyEnvironment = (() => {
  'use strict';
  const tau = Math.PI * 2;
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const wrap = (n, span) => ((n % span) + span) % span;
  const shorePlate = document.createElement('canvas');
  const bank = shorePlate.getContext('2d');
  const bankHeight = 320;
  const cloudBanks = [
    {x: -220, altitude: 330, size: 1.12, depth: .024, alpha: .39},
    {x: 390, altitude: 175, size: .60, depth: .042, alpha: .23},
    {x: 990, altitude: 290, size: 1.32, depth: .030, alpha: .33},
    {x: 1680, altitude: 131, size: .83, depth: .042, alpha: .23},
  ];

  function gradient(c, y0, y1, stops) {
    const g = c.createLinearGradient(0, y0, 0, y1);
    for (const [at, colour] of stops) g.addColorStop(at, colour);
    return g;
  }
  function wave(x, s) {
    const a = x + s.travel * .72;
    let disturbance = 0;
    if (s.splashAge < 1.15 && s.mode !== 'intro') {
      const heroX = s.width * (s.width < s.height ? .36 : .34);
      const impactX = heroX + s.splashOffset - (s.travel - s.splashTravel);
      const front = Math.abs(x - impactX) - s.splashAge * 113;
      disturbance = Math.cos(front * .10) * Math.exp(-front * front / 750) *
        (1 - s.splashAge / 1.15) * 6;
    }
    const swell = a * .0135 + s.time * 1.24;
    return disturbance + 5.7 * Math.sin(swell) + 1.25 * Math.sin(2 * swell - .8)
      + 2.05 * Math.sin(a * .029 - s.time * .89) + .52 * Math.sin(a * .064 + s.time * 1.78);
  }
  function belowSurface(s, surface, left = -8, right = s.width + 8, bottom = s.height + 16) {
    const path = new Path2D();
    path.moveTo(left, surface + wave(left, s));
    for (let x = left + 6; x < right; x += 6) path.lineTo(x, surface + wave(x, s));
    path.lineTo(right, surface + wave(right, s));
    path.lineTo(right, bottom);
    path.lineTo(left, bottom);
    path.closePath();
    return path;
  }

  function sunPosition(s) {
    return s.width * (.26 + Math.sin(s.travel / 7300) * .08);
  }
  function cloud(c, x, y, size, alpha) {
    c.save();
    c.translate(x, y);
    c.scale(size, size);
    c.globalAlpha = alpha;
    c.beginPath();
    c.moveTo(-158, 7);
    c.bezierCurveTo(-131, 5, -118, -1, -92, 0);
    c.bezierCurveTo(-70, 1, -64, -16, -39, -15);
    c.bezierCurveTo(-19, -28, 3, -21, 22, -13);
    c.bezierCurveTo(43, -10, 45, -5, 61, -7);
    c.bezierCurveTo(80, -9, 91, 2, 117, 2);
    c.quadraticCurveTo(148, 6, 181, 8);
    c.bezierCurveTo(99, 11, 66, 6, 14, 10);
    c.bezierCurveTo(-47, 15, -116, 11, -158, 7);
    c.fillStyle = gradient(c, -25, 13, [[0,'#baa5c0'],[.57,'#e5b9be'],[1,'#ffe0b9']]);
    c.fill();
    // Thin streaks of light on the downwind side follow the main cloud bank.
    c.beginPath();
    c.moveTo(-151,8); c.bezierCurveTo(-80,15,-45,9,-16,10);
    c.bezierCurveTo(-47,16,-112,15,-151,8);
    c.moveTo(36,6); c.bezierCurveTo(71,1,110,8,143,7);
    c.bezierCurveTo(98,12,65,7,36,6);
    c.fillStyle = '#ffe6c1'; c.fill();
    c.restore();
  }
  function paintSky(c, s, shoreY) {
    c.fillStyle = gradient(c, shoreY - s.height * .98, shoreY + 25, [
      [0,'#767eab'], [.33,'#baa9c3'], [.65,'#efc6b9'], [.87,'#f9cfac'], [1,'#f5debc']
    ]);
    c.fillRect(0, 0, s.width, s.height);
    const x = sunPosition(s), y = shoreY - clamp(s.height * .35, 160, 290);
    const halo = c.createRadialGradient(x, y, 15, x, y, 175);
    halo.addColorStop(0, '#ffebbd7a'); halo.addColorStop(1, '#ffeac400');
    c.fillStyle = halo; c.fillRect(x - 175, y - 175, 350, 350);
    c.beginPath(); c.arc(x, y, 31, 0, tau);
    c.fillStyle = '#fff0ca'; c.fill();
    for (const b of cloudBanks) {
      for (let cx = wrap(b.x - s.travel * b.depth + 220, 2340) - 220; cx < s.width + 220; cx += 2340) {
        cloud(c, cx, shoreY - b.altitude, b.size, b.alpha);
      }
    }
  }

  function paintRiver(c, s, surface, shoreY) {
    const width = Math.ceil(s.width);
    if (shorePlate.width !== width || shorePlate.height !== bankHeight) {
      shorePlate.width = width;
      shorePlate.height = bankHeight;
    }
    JourneyShore.paint(bank, s, width, bankHeight);
    c.fillStyle = gradient(c, shoreY, surface + 15, [
      [0,'#dbbfc2'],[.35,'#bbb6c1'],[.73,'#a7b7bb'],[1,'#a2c2bf']
    ]);
    c.fillRect(0, shoreY, s.width, surface - shoreY + 32);
    c.drawImage(shorePlate, 0, shoreY - bankHeight);
    // The same quay that silhouettes the sky supplies the reflection, including
    // the open spans of bridges. Micro-waves shear each band independently.
    const reach = surface - shoreY + 19;
    const firstBand = Math.max(0, Math.floor(-shoreY / 4) * 4);
    for (let y = firstBand; y < reach && shoreY + y < s.height; y += 4) {
      const h = Math.min(4, reach - y), t = y / reach;
      const from = bankHeight * (1 - (y+h)/reach);
      const distortion = Math.sin(y*.19+s.time*1.9) + .53*Math.sin(y*.48-s.time*1.23);
      c.save();
      c.globalAlpha = .51 * (1-t) * (1-.23*Math.sin(y*.94)**2);
      c.translate(distortion * (.38+t*5), shoreY+y+h);
      c.scale(1,-1);
      c.drawImage(shorePlate, 0, Math.max(0,from), width, h*bankHeight/reach, 0,0,width,h+.4);
      c.restore();
    }
    const sun = sunPosition(s), depth = surface - shoreY;
    for (let i=0;i<54;i++) {
      const t=(i+.5)/54, y=shoreY+depth*t;
      const flicker=Math.sin(s.time*(.66+t)+i*13.9);
      const x=sun+Math.sin(i*14.17+t*.8+s.time*.25)*(10+98*t);
      const half=(2+16*t)*(1+.6*flicker);
      c.fillStyle = 'rgba(255,230,180,'+(.13+.17*(1-t)+.09*flicker)+')';
      c.fillRect(x-half, y, half*2, .65+t*.8);
    }
  }

  // A soft, refracted pool of sunlight below the same sun that lights the shore.
  // Bake the diffuse edges once. The surface clips the top and the passage of
  // swells shifts the small bundles without disturbing any solid terrain.
  const lightPlate = document.createElement('canvas');
  lightPlate.width = 540; lightPlate.height = 355;
  const light = lightPlate.getContext('2d');
  light.transform(1,0,.33,1,0,0);
  for (const [x,w,a] of [[21,66,.10],[103,24,.14],[155,56,.15],[225,26,.09],[301,82,.07]]) {
    const beam = light.createLinearGradient(x,0,x+w,0);
    beam.addColorStop(0,'rgba(255,240,187,0)');
    beam.addColorStop(.36,'rgba(255,240,187,'+a+')');
    beam.addColorStop(1,'rgba(255,240,187,0)');
    light.fillStyle=beam;light.fillRect(x,0,w,355);
  }
  light.resetTransform();
  light.globalCompositeOperation='destination-in';
  light.fillStyle=gradient(light,0,355,[[0,'#fff'],[.45,'#ffffff8a'],[1,'#ffffff00']]);
  light.fillRect(0,0,540,355);

  function surfaceFinish(c, s, surface) {
    if (surface < -19 || surface > s.height + 12) return;
    const sun = sunPosition(s);
    // Close to the camera, the bright lip only catches the sun on a few crests.
    for (let i = 0; i < Math.ceil(s.width / 53) + 2; i++) {
      const step = Math.floor(s.travel*.72/53) + i;
      const x = step*53 - s.travel*.72 - 48;
      const intensity=.5+.5*Math.sin(step*5.16+s.time*.82);
      const length=6+intensity*32;
      const glancing=Math.exp(-Math.abs(x+length*.5-sun)/Math.max(170,s.width*.27));
      c.beginPath();
      for(let dx=0;dx<=length;dx+=2.6) {
        const y=surface + wave(x+dx,s);
        if(dx===0)c.moveTo(x,y);else c.lineTo(x+dx,y);
      }
      c.strokeStyle='rgba(255,243,206,'+(.08+(.22+.49*glancing)*intensity)+')';
      c.lineWidth=.65+1.15*intensity; c.stroke();
    }
  }
  function refractedRipples(c, s, surface) {
    if (surface < -52) return;
    const drift = s.travel * .70;
    const first = Math.floor((drift - 120) / 101);
    const end = Math.ceil((drift + s.width + 100) / 101);
    c.lineCap = 'round';
    for (let i = first; i < end; i++) {
      const phase = i * 8.53;
      const x = i * 101 - drift + 22 * Math.sin(phase);
      const depth = 5 + 17 * (.5 + .5 * Math.sin(phase*.57));
      const pulse = .5 + .5 * Math.cos(phase + s.time*.71);
      const span = 17 + 39 * pulse;
      const lineY = dx => surface + depth + .65 * wave(x + dx, s)
        + 1.3 * Math.sin(dx * .065 + phase + s.time);
      c.beginPath(); c.moveTo(x, lineY(0));
      c.quadraticCurveTo(x + span*.53, lineY(span*.53)-2, x+span, lineY(span));
      c.strokeStyle = 'rgba(214,243,213,' + (.065 + .16*pulse) + ')';
      c.lineWidth = .8 + .5*pulse; c.stroke();
    }
  }

  function background(c,s,surface) {
    const shoreY=surface-clamp((surface+40)*.23,24,180);
    if (surface > -14) {
      paintSky(c,s,shoreY);
      paintRiver(c,s,surface,shoreY);
    }
    if (surface < s.height + 14) {
      c.save();
      if (surface > -14) c.clip(belowSurface(s,surface));
      JourneyOcean.seabed(c,s,surface);
      // Long, diffuse shafts linger in the blue below the sunlit canopy. They
      // recede past the top naturally on a deep dive, leaving the rift in shade.
      if(surface+910>0){
        const x=sunPosition(s)-208+8*Math.sin(s.time*.41);
        c.save();c.globalAlpha*=.64;
        c.drawImage(lightPlate,x,surface-14,710+17*Math.sin(s.time*.36),910);
        c.restore();
      }
      if(surface+355>0) {
        const x=sunPosition(s)-175+7*Math.sin(s.time*.78);
        c.drawImage(lightPlate,x,surface-11,540+13*Math.sin(s.time*.56),355);
      }
      refractedRipples(c, s, surface);
      c.restore();
    }
  }
  function foreground(c,s,surface) {
    if(surface<s.height+14) JourneyOcean.foreground(c,s,surface);
  }
  return {wave, belowSurface, background, foreground, surfaceFinish};
})();
