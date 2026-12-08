/* One camera and one wave profile for the painted bank, reflection and reef. */
const JourneyEnvironment = (() => {
  'use strict';
  const surfaceMargin = 19;
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  // Scale both axes of a submerged plane by the same inverse distance.
  // The waterline follows the camera 1:1; solid landmarks further back do not.
  function waterPlaneY(s, surface, worldDepth, factor) {
    const center = s.height * .5;
    return center + (surface - center + worldDepth) * factor;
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

  // The low sun picks out a narrow range of normals. Short capillary waves
  // cross the main swell, breaking a long crest into individual moving facets.
  function surfaceOptics(x, s) {
    const a = x + s.travel * .72;
    const t = s.time;
    const slope = (wave(x + 1.5, s) - wave(x - 1.5, s)) / 3;
    const chop = .054 * Math.cos(a * .091 - t * 2.65 + .85 * Math.sin(a * .025 + t * .81))
      + .032 * Math.cos(a * .169 + t * 3.72);
    const offset = (slope + chop - .079) / .050;
    return Math.exp(-.5 * offset * offset);
  }

  // Diffuse, transmitted sky light loses contrast with depth. Refracted
  // patterns are resolved on the seabed, where light actually hits a surface.
  function waterLight(c, s, surface) {
    if (surface < -210 || surface >= s.height + surfaceMargin) return;
    const spread = clamp(s.width * .34, 100, 410);
    const sun = JourneyShore.sunX(s);
    const meanSlope = (wave(sun + 32,s) - wave(sun - 32,s)) / 64;
    c.save();
    c.globalAlpha *= (.52 + .48 * JourneyShore.solarVisibility(s)) * (.92 + .40 * meanSlope);
    c.translate(sun - meanSlope * 32, surface - 9);
    c.scale(spread, 210);
    const scatter = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    scatter.addColorStop(0, 'rgba(255,226,169,.16)');
    scatter.addColorStop(.47, 'rgba(243,224,181,.074)');
    scatter.addColorStop(1, 'rgba(231,230,204,0)');
    c.fillStyle = scatter;
    c.fillRect(-1,-1,2,2);
    c.restore();
  }

  // Paint just the moving crest into a narrow strip. Sample the river's
  // existing reflection pixels directly so the scene canvas never has to
  // flush and copy the underwater and sky layers for this optical pass.
  const crest = document.createElement('canvas');
  const crestContext = crest.getContext('2d');
  const crestCenter = 17, crestRows = 40;
  let crestFrame, crestPixels;

  function refractCrest(c, s, surface, river) {
    const top = surface - crestCenter;
    if (top + crestRows <= 0 || top >= s.height) return;
    const width = clamp(Math.ceil(s.width * Math.min(1, (s.scale ?? 1) * 1.25)), 16, 1000);
    if (!crestFrame || crestFrame.width !== width) {
      crest.width = width;
      crest.height = crestRows;
      crestFrame = crestContext.createImageData(width, crestRows);
      crestPixels = new Uint32Array(crestFrame.data.buffer);
    }
    crestPixels.fill(0);
    const step = s.width / width;
    let left = wave(0, s);
    for (let col = 0; col < width; col++) {
      const x = (col + .5) * step;
      const right = wave((col + 1) * step, s);
      const slope = (right - left) / step;
      const face = clamp(.35 + slope * 3.45, 0, 1);
      const y = crestCenter + (left + right) * .5;
      left = right;
      const waterEnd = y + 1.3 + 4.5 * face;
      const reflectionStart = y - .28;
      const reflectionEnd = y + .27 + 2.9 * face;
      let pigment = 0;
      if (river && face > .07) {
        const u = clamp(Math.floor((x - slope * 26) * river.width / s.width), 0, river.width - 1);
        const v = clamp(Math.floor((surface - 5.5 - 13 * face - river.top) / river.dy), 0, river.rows - 1);
        pigment = river.pixels[v * river.width + u];
      }
      const warmRed = pigment & 255, warmGreen = (pigment >>> 8) & 255, warmBlue = (pigment >>> 16) & 255;
      const waterRed = 102 - 13 * face, waterGreen = 191 + 6 * face, waterBlue = 197 + 10 * face;
      const reflectionStrength = pigment ? .11 + .48 * face : 0;
      for (let row = Math.max(0, Math.floor(reflectionStart)); row < Math.min(crestRows, waterEnd); row++) {
        const reflection = reflectionStrength * coverage(row, reflectionStart, reflectionEnd);
        const transmission = .36 * coverage(row, y, waterEnd) * (1 - reflection);
        const alpha = reflection + transmission;
        if (alpha <= 0) continue;
        const red = (warmRed * reflection + waterRed * transmission) / alpha;
        const green = (warmGreen * reflection + waterGreen * transmission) / alpha;
        const blue = (warmBlue * reflection + waterBlue * transmission) / alpha;
        crestPixels[row * width + col] = ((alpha * 255) << 24) | (blue << 16) | (green << 8) | red;
      }
    }
    crestContext.putImageData(crestFrame, 0, 0);
    c.drawImage(crest, 0, top, s.width, crestRows);
  }

  function coverage(row, top, bottom) {
    return Math.max(0, Math.min(row + 1, bottom) - Math.max(row, top));
  }

  function surfaceFinish(c, s, surface) {
    if (surface < -surfaceMargin || surface >= s.height + surfaceMargin) return;
    const sun = JourneyShore.sunX(s);
    const visible = JourneyShore.solarVisibility(s);
    const spread = clamp(s.width * .17, 54, 210);
    // Group contiguous facets by radiance for a few antialiased strokes.
    // Penumbra keeps a cool glimmer when the sun slips behind the skyline.
    const strokes = [new Path2D(), new Path2D(), new Path2D(), new Path2D()];
    const underside = new Path2D();
    const step = 4.5;
    let y = surface + wave(0, s);
    let previous = -1;
    for (let x = 0; x < s.width; x += step) {
      const end = Math.min(x + step, s.width);
      const mid = (x + end) * .5;
      const dist = (mid - sun) / spread;
      const sky = .16 + .22 * Math.exp(-dist * dist * .52);
      const light = surfaceOptics(mid, s) * (sky + (1 - sky) * visible * Math.exp(-dist * dist * 1.7));
      const level = light > .79 ? 3 : light > .47 ? 2 : light > .225 ? 1 : light > .14 ? 0 : -1;
      const next = surface + wave(end, s);
      if (level >= 0) {
        if (previous !== level) strokes[level].moveTo(x, y);
        strokes[level].lineTo(end, next);
        // Crossing capillary ripples briefly double the highlight on the
        // steepest crests; the transmitted glint stays within the wave face.
        const phase = (mid + s.travel * .72) * .151 - s.time * 2.42;
        const crossing = Math.sin(phase + .9 * Math.cos(phase * .41 + s.time * .63));
        if (light > .39 && crossing > .05) {
          const rise = (next - y) / step;
          const drop = 1.7 + 6.4 * Math.max(0, rise) + crossing * 1.6;
          underside.moveTo(x, y + drop * .80);
          underside.quadraticCurveTo(mid, (y + next) * .5 + drop + .45, end, next + drop);
        }
      }
      previous = level;
      y = next;
    }
    const inks = ['rgba(206,222,225,.35)', 'rgba(245,195,161,.53)',
      'rgba(255,210,154,.78)', 'rgba(255,240,191,.96)'];
    c.save();
    c.lineCap = c.lineJoin = 'round';
    c.lineWidth = .7;
    c.strokeStyle = 'rgba(248,225,175,.53)';
    c.stroke(underside);
    for (let i = 0; i < strokes.length; i++) {
      c.strokeStyle = inks[i];
      c.lineWidth = .65 + i * .31;
      c.stroke(strokes[i]);
    }
    c.restore();
  }
  function background(c, s, surface) {
    let river;
    if (surface > -surfaceMargin) {
      const shoreY = surface - clamp((surface + 40) * .23, 24, 180);
      river = JourneyShore.draw(c, s, surface, shoreY);
    }
    if (surface >= s.height + surfaceMargin) return;
    c.save();
    if (surface > -surfaceMargin) c.clip(belowSurface(s, surface));
    JourneyOcean.seabed(c, s, surface);
    c.restore();
    refractCrest(c, s, surface, river);
  }
  function foreground(c,s,surface) {
    if (surface >= s.height + surfaceMargin) return;
    if (surface <= -surfaceMargin) {
      JourneyOcean.foreground(c,s,surface);
      return;
    }
    c.save();
    c.clip(belowSurface(s,surface));
    JourneyOcean.foreground(c,s,surface);
    c.restore();
  }
  return {waterLight, surfaceOptics, wave, belowSurface, waterPlaneY, background, foreground, surfaceFinish};
})();
