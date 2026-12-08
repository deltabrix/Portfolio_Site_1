/* The Moscow River. A continuous painted bank with two historic-to-modern
   residential transitions, a far cloud layer and moving water in perspective. */
const JourneyShore = (() => {
  'use strict';
  const panelWidth = 1540;
  const course = panelWidth * 4;
  const waterline = 700;
  const pending = [];
  function load(name, folder = 'city') {
    const image = new Image();
    image.decoding = 'async';
    pending.push(new Promise(resolve => {
      image.onerror = resolve;
      image.onload = () => {
        if (image.decode) image.decode().catch(() => {}).then(resolve);
        else resolve();
      };
    }));
    image.src = 'art/play/' + folder + '/' + name + '.webp';
    return image;
  }
  const cloudLayers = [
    {images: [load('cloud-violet', 'sky-v21'), load('cloud-bank', 'sky-v21')], spacing: 679, start: 64, width: 165,
      top: .27, vertical: .11, parallax: .019, wind: .8, alpha: .55},
    {images: [load('cloud-rose', 'sky-v21'), load('cloud-wisp', 'sky-v21')], spacing: 872, start: 258, width: 219,
      top: .137, vertical: .18, parallax: .034, wind: 1.4, alpha: .78}
  ];
  const panels = Array.from({length: 4}, (_, index) => load('city-river-' + index, 'city-v21'));
  const plane = load('city-plane');
  const mansion = load('river-mansion', 'city-v21');
  // Bank coordinates put its lower storeys behind the trees on the embankment.
  const residence = { x: 2390, top: 487, width: 276 };
  const mansionHeight = () => residence.width * mansion.naturalHeight / mansion.naturalWidth;
  // The heights of the painted roof silhouette, sampled every 44 source pixels
  // in ninths of a source row. Use the same skyline to occlude its solar path.
  const roof = new Uint8Array([
    55,58,59,65,66,67,67,66,64,63,62,61,61,58,56,55,50,53,48,46,45,43,40,37,35,39,41,40,
    38,38,40,35,36,22,42,35,35,39,39,52,55,55,57,57,59,59,59,59,58,58,60,61,62,62,63,64,
    63,62,65,65,66,66,64,66,65,65,64,64,63,62,63,64,66,69,69,70,70,70,70,68,71,69,68,67,
    66,55,55,41,44,30,28,25,22,41,31,32,22,22,25,32,9,12,22,26,13,16,49,49,58,59,62,63,
    63,64,65,64,66,64,66,66,65,65,63,63,64,63,62,62,61,59,59,58,59,58,59,60,57,57,56,54
  ]);
  let reflection;
  const ready = Promise.all(pending).then(() => {
    if (!panels.every(loaded)) return;
    try {
      reflection = reflectedPaint();
    } catch (error) {
      // Browsers can prohibit pixel reads for artwork opened from local files.
      if (error.name !== 'SecurityError') throw error;
    }
  });
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const wrap = (value, period) => ((value % period) + period) % period;
  const travel = s => s.shoreTravel ?? s.travel;
  const loaded = image => image.complete && image.naturalWidth > 0;
  const solarRadius = height => clamp(height * .04, 22.4, 35.2);

  function sunX(s) {
    return s.width * (.185 + .042 * Math.sin(travel(s) * .00013));
  }

  // Bake the chromatic falloff once. Only scattered light is translucent
  // over the moving cloud painting; the disc has its own soft limb.
  const solarDisc = document.createElement('canvas');
  solarDisc.width = solarDisc.height = 384;
  const solarPaint = solarDisc.getContext('2d');
  const middle = solarDisc.width / 2;
  const glow = solarPaint.createRadialGradient(middle, middle, 15, middle, middle, middle);
  glow.addColorStop(0, 'rgba(255,224,164,.56)');
  glow.addColorStop(.20, 'rgba(255,203,143,.36)');
  glow.addColorStop(.50, 'rgba(255,167,116,.15)');
  glow.addColorStop(.78, 'rgba(248,143,113,.045)');
  glow.addColorStop(1, 'rgba(248,143,113,0)');
  solarPaint.fillStyle = glow;
  solarPaint.fillRect(0, 0, solarDisc.width, solarDisc.height);
  const coreRadius = 45;
  const core = solarPaint.createRadialGradient(middle, middle, 0, middle, middle, coreRadius);
  core.addColorStop(0, 'rgba(255,237,191,.97)');
  core.addColorStop(.72, 'rgba(255,233,179,.96)');
  core.addColorStop(.88, 'rgba(255,227,164,.94)');
  core.addColorStop(.94, 'rgba(255,222,155,.79)');
  core.addColorStop(1, 'rgba(255,215,146,0)');
  solarPaint.fillStyle = core;
  solarPaint.fillRect(middle - coreRadius, middle - coreRadius, coreRadius * 2, coreRadius * 2);

  // The broader atmospheric light has an elliptical footprint along the horizon.
  // It stays behind the clouds; the existing solar disc supplies the small aureole.
  const atmosphere = document.createElement('canvas');
  atmosphere.width = atmosphere.height = 256;
  const air = atmosphere.getContext('2d');
  const haze = air.createRadialGradient(128, 128, 0, 128, 128, 128);
  haze.addColorStop(0, 'rgba(255,215,168,.45)');
  haze.addColorStop(.32, 'rgba(255,204,157,.27)');
  haze.addColorStop(.70, 'rgba(255,191,149,.095)');
  haze.addColorStop(1, 'rgba(255,184,146,0)');
  air.fillStyle = haze;
  air.fillRect(0, 0, 256, 256);

  function paintClouds(c, s, shoreY) {
    const alpha = c.globalAlpha;
    for (const layer of cloudLayers) {
      const drift = travel(s) * layer.parallax + s.time * layer.wind;
      const first = Math.floor((drift - layer.start) / layer.spacing);
      const last = Math.ceil((drift + s.width - layer.start) / layer.spacing);
      c.globalAlpha = alpha * layer.alpha;
      for (let i = first; i <= last; i++) {
        const variant = Math.abs(i) % layer.images.length;
        const cloud = layer.images[variant];
        if (!loaded(cloud)) continue;
        const beat = Math.sin(i * 2.41);
        const width = layer.width * (1 + .23 * beat + .30 * variant);
        const height = width * cloud.naturalHeight / cloud.naturalWidth;
        const x = layer.start + i * layer.spacing + beat * 72 - drift - width * .5;
        const y = s.height * layer.top + (shoreY - s.height * .5) * layer.vertical
          + 32 * Math.sin(i * 1.91) + 1.3 * Math.sin(s.time * .047 + i * 2);
        if (x + width < 0 || x > s.width || y + height < 0 || y > shoreY) continue;
        c.drawImage(cloud, x, y, width, height);
      }
    }
    c.globalAlpha = alpha;
  }

  function paintSky(c, s, shoreY) {
    if (shoreY < 0) return;
    const h = s.height;
    const wash = c.createLinearGradient(0, shoreY - h * 1.28, 0, shoreY + h * .03);
    wash.addColorStop(0, '#343c63');
    wash.addColorStop(.22, '#544d7b');
    wash.addColorStop(.47, '#925c86');
    wash.addColorStop(.68, '#cb6b80');
    wash.addColorStop(.84, '#ef877c');
    wash.addColorStop(1, '#ffc192');
    c.fillStyle = wash;
    c.fillRect(0, 0, s.width, shoreY + 2);
    const discY = shoreY - Math.min(116, h * .147);
    const glowWidth = Math.max(640, s.width * 1.1);
    const glowHeight = h * .67;
    c.drawImage(atmosphere, sunX(s) - glowWidth * .51, discY - glowHeight * .46,
      glowWidth, glowHeight);
    paintClouds(c, s, shoreY);
    const extent = solarRadius(h) * middle / coreRadius;
    c.drawImage(solarDisc, sunX(s) - extent, discY - extent, extent * 2, extent * 2);
    if (loaded(plane)) {
      // The distant aircraft follows its own clock and a fixed band of sky.
      const cycle = s.width + 580;
      const planeX = s.width + 80 - wrap(s.time * 18 + s.width * .49, cycle);
      const planeY = h * .17;
      const reach = clamp(s.width * .033, 24, 46);
      if (planeX > -reach && planeX < s.width && planeY < shoreY) {
        c.drawImage(plane, planeX, planeY, reach, reach * 40 / 77);
      }
    }
  }

  // Crop from contiguous panels. Their two-pixel painted gutters make the
  // natural filter taps on either side of an atlas division identical.
  function strip(c, leftWorld, zoom, width, sy, sh, dy, dh) {
    if (dh <= 0) return;
    let u = wrap(leftWorld, course);
    let screen = 0;
    while (screen < width - .001) {
      const n = Math.floor(u / panelWidth);
      const x = u - n * panelWidth;
      const len = Math.min((width - screen) / zoom, panelWidth - x);
      const dest = len * zoom;
      if (loaded(panels[n])) {
        c.drawImage(panels[n], x + 2, sy, len + .32 / zoom, sh, screen, dy, dest + .32, dh);
      }
      screen += dest;
      u = n + 1 >= panels.length ? 0 : (n + 1) * panelWidth;
    }
  }

  function scaleFor(s) {
    return clamp(.47 + .00017 * s.width, .515, .80) * clamp(s.height / 760, .80, 1);
  }

  function leftBank(s, zoom) {
    return 825 - s.width * .5 / zoom + travel(s) * .34 / zoom;
  }

  function solarVisibility(s) {
    const zoom = scaleFor(s);
    const u = wrap(leftBank(s, zoom) + sunX(s) / zoom - 22, course) / 44;
    const i = Math.floor(u);
    const blend = u - i;
    const roofY = (roof[i] * (1 - blend) + roof[(i + 1) % roof.length] * blend) * 9;
    const bankX = wrap(leftBank(s, zoom) + sunX(s) / zoom, course);
    const behindMansion = loaded(mansion) && bankX > residence.x + 4 && bankX < residence.x + residence.width - 4;
    const skyline = behindMansion ? Math.min(roofY, residence.top + 9) : roofY;
    const disc = waterline - Math.min(116, s.height * .147) / zoom;
    const diameter = 2 * solarRadius(s.height) / zoom;
    const fraction = clamp(.5 + (skyline - disc - 8) / diameter, 0, 1);
    return fraction * fraction * (3 - 2 * fraction);
  }

  // Cache the original brushwork and a muted, inverted image of the actual
  // waterfront. Both share one waterfront coordinate system. This only reads
  // back a canvas when the local artwork has finished decoding.
  const paintHeight = 187;
  const paintWidth = course / 2;
  function reflectedPaint() {
    const canvas = document.createElement('canvas');
    canvas.width = paintWidth;
    canvas.height = paintHeight;
    const ctx = canvas.getContext('2d', {willReadFrequently:true});
    const step = panelWidth / 2;
    panels.forEach((image, i) => {
      ctx.drawImage(image, 2, waterline, panelWidth, paintHeight, i * step, 0, step, paintHeight);
    });
    const pigment = ctx.getImageData(0, 0, paintWidth, paintHeight).data;
    ctx.clearRect(0, 0, paintWidth, paintHeight);
    ctx.translate(0, paintHeight);
    ctx.scale(1, -1);
    if (loaded(mansion)) {
      const reflectY = paintHeight / 290;
      ctx.drawImage(mansion, residence.x / 2, (residence.top - waterline + 290) * reflectY,
        residence.width / 2, mansionHeight() * reflectY);
    }
    panels.forEach((image, i) => {
      ctx.drawImage(image, 2, waterline - 290, panelWidth, 290, i * step, 0, step, paintHeight);
    });
    const bank = ctx.getImageData(0, 0, paintWidth, paintHeight).data;
    for (let y = 0; y < paintHeight; y++) {
      const share = .17 + .19 * y / paintHeight;
      for (let x = 0; x < paintWidth; x++) {
        const i = (y * paintWidth + x) * 4;
        const weight = share * bank[i + 3] / 255;
        pigment[i] += (bank[i] * .81 + 17 - pigment[i]) * weight;
        pigment[i + 1] += (bank[i + 1] * .77 + 13 - pigment[i + 1]) * weight;
        pigment[i + 2] += (bank[i + 2] * .81 + 21 - pigment[i + 2]) * weight;
      }
    }
    // Wrap one extra column to keep bilinear sampling continuous at the loop.
    const stride = (paintWidth + 1) * 4;
    const result = new Uint8ClampedArray(stride * paintHeight);
    for (let y = 0; y < paintHeight; y++) {
      const from = y * paintWidth * 4;
      result.set(pigment.subarray(from, from + paintWidth * 4), y * stride);
      result.set(pigment.subarray(from, from + 4), y * stride + paintWidth * 4);
    }
    return result;
  }

  let water;
  function waterBuffer(width, height) {
    if (water?.canvas.width === width && water.canvas.height === height) return water;
    const canvas = water?.canvas || document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', {alpha:false});
    const frame = ctx.createImageData(width, height);
    const pixels = new Uint32Array(frame.data.buffer);
    water = {canvas, ctx, frame, pixels, samples:new Float32Array(width),
      faces:new Float32Array(width), rose:new Float32Array(width)};
    return water;
  }

  // A rough surface samples different reflected rays at neighbouring points.
  // Three oblique waves travel through one another. Their normals determine
  // both the sampled pigment and the individual facets reflecting the sun.
  function river(c, s, surface, bankY, left, zoom) {
    const top = Math.max(0, bankY);
    const bottom = Math.min(surface + 15, s.height);
    if (bottom <= top) return;
    const depth = surface + 15 - bankY;
    if (!reflection) {
      c.fillStyle = '#956c78';
      c.fillRect(0, top, s.width, bottom - top);
      const first = (top - bankY) / depth;
      strip(c, left, zoom, s.width, waterline + first * (paintHeight-1),
        (bottom-top) / depth * (paintHeight-1), top, bottom-top);
      return;
    }
    const screenScale = Math.min(1, s.scale ?? 1);
    const width = Math.ceil(Math.min(690, s.width * screenScale * .78));
    // The backing buffer tracks viewport size, never camera altitude. During a
    // crossing we update and copy just the visible rows of this reserved band.
    const height = 140;
    const target = waterBuffer(width, height);
    const pixelHeight = Math.max(1, Math.min(height, Math.ceil((bottom - top) * screenScale * .78)));
    const stride = (paintWidth + 1) * 4;
    const dx = s.width / width;
    const dy = (bottom - top) / pixelHeight;
    const solar = sunX(s);
    const visible = solarVisibility(s);
    const sourceLeft = wrap(left, course);
    const time = s.time, motion = s.travel;
    for (let j = 0; j < width; j++) {
      const x = (j + .5) * dx;
      target.samples[j] = wrap((sourceLeft + x / zoom) * .5, paintWidth);
      // The whole western cloud bank radiates warm light, even when the disc
      // has slipped behind a dome. Its angular extent is much wider than the sun.
      const skyAngle = (x - solar) / Math.max(115, s.width * .39);
      target.rose[j] = 1 / (1 + skyAngle * skyAngle);
    }
    // Sample the true near waterline at generous spacing, then interpolate.
    const optics = JourneyEnvironment.surfaceOptics;
    const skip = Math.max(2, Math.round(9 / dx));
    let face = optics ? optics(dx * .5, s) : .5;
    for (let start = 0; visible > .002 && start < width; start += skip) {
      const end = Math.min(width, start + skip);
      const next = optics ? optics((end + .5) * dx, s) : .5;
      for (let j = start; j < end; j++) target.faces[j] = face + (next - face) * (j-start) / (end-start);
      face = next;
    }

    for (let row = 0; row < pixelHeight; row++) {
      const depthFraction = (top + (row + .5) * dy - bankY) / depth;
      const perspective = .24 + depthFraction * .76;
      // Compress successive ripples towards the quay. Distant facets smaller
      // than a sample merge back into the broad reflected light.
      const z = -Math.log(.29 + depthFraction);
      const resolve = Math.min(1, (depth / dy) * (.29 + depthFraction) / 58);
      const amplitude = depthFraction * (1.55 + 1.3 * depthFraction);
      const near = clamp((depthFraction - .70) / .30, 0, 1);
      const angleA = 106 * z + time * 1.34;
      const angleB = 74 * z - time * 1.74 + .8;
      const angleC = 47 * z + time * .93 - .4;
      const kA = .031 / perspective, kB = -.049 / perspective, kC = .016 / perspective;
      // Separate phase origins preserve parallax without shearing the
      // entire ripple field as the journey distance grows.
      const a = angleA + kA * dx * .5 + motion * .020;
      const b = angleB + kB * dx * .5 - motion * .033;
      const d = angleC + kC * dx * .5 + motion * .011;
      let sa = Math.sin(a), ca = Math.cos(a), sb = Math.sin(b), cb = Math.cos(b);
      let sc = Math.sin(d), cc = Math.cos(d);
      const da = Math.sin(kA * dx), ea = Math.cos(kA * dx);
      const db = Math.sin(kB * dx), eb = Math.cos(kB * dx);
      const dc = Math.sin(kC * dx), ec = Math.cos(kC * dx);
      const sunWidth = 9 + (18 + Math.min(45, s.width * .035)) * depthFraction;
      const baseY = depthFraction * (paintHeight - 2);
      for (let j = 0; j < width; j++) {
        let u = target.samples[j] + amplitude * (.73 * sa + .48 * sb - .27 * cc);
        if (u < 0) u += paintWidth;
        if (u >= paintWidth) u -= paintWidth;
        const v = clamp(baseY + amplitude * (ca * 1.1 - cb * .66 + sc * .78), 0, paintHeight - 1.001);
        const ix = u | 0, iy = v | 0;
        const frX = u - ix, frY = v - iy;
        const i = iy * stride + ix * 4, n = i + stride;
        const w01 = (1 - frX) * frY, w11 = frX * frY;
        const w10 = frX - w11, w00 = 1 - frY - w10;
        let red = reflection[i]*w00 + reflection[i+4]*w10 + reflection[n]*w01 + reflection[n+4]*w11;
        let green = reflection[i+1]*w00 + reflection[i+5]*w10 + reflection[n+1]*w01 + reflection[n+5]*w11;
        let blue = reflection[i+2]*w00 + reflection[i+6]*w10 + reflection[n+2]*w01 + reflection[n+6]*w11;
        const slope = ca * .52 + cb * .31 + cc * .23;
        // Broad rose and violet cloud reflections trade places on opposing
        // facets. Narrow gold flashes below come only from the visible disc.
        const tilt = clamp(.49 + slope * .39 + (sc - sb) * .12, 0, 1);
        const warmSky = tilt * tilt * (.23 + perspective * .045);
        const coolSky = (1 - tilt) * (1 - tilt) * .17;
        const rose = target.rose[j];
        red += (198 + 38 * rose - red) * warmSky + (91 - red) * coolSky;
        green += (98 + 33 * rose - green) * warmSky + (82 - green) * coolSky;
        blue += (130 - 5 * rose - blue) * warmSky + (126 - blue) * coolSky;
        const incident = ((j + .5) * dx - solar) / sunWidth;
        if (visible > .002 && Math.abs(incident) < 4.4) {
          const lateral = incident - .78 * sa + .41 * sb - .23 * sc;
          const facing = (slope - .22) * 4.65;
          const fit = 1 / (1 + lateral * lateral * 1.25 + facing * facing);
          const ambient = .074 / (1 + incident * incident * 1.7);
          const flash = fit * fit * (.43 + .65 * fit) * resolve;
          const glint = visible * Math.min(1, ambient + flash * (1 + near * (target.faces[j] - .6) * .82));
          red += (255 - red) * glint;
          green += (225 - green) * glint;
          blue += (161 - blue) * glint;
        }
        // Clamp before packing so a fully aligned sun-facing facet saturates
        // in this channel, without carrying into an adjacent color channel.
        target.pixels[row * width + j] = (255 << 24) | (clamp(blue, 0, 255) << 16)
          | (clamp(green, 0, 255) << 8) | clamp(red, 0, 255);
        const oldA = sa, oldB = sb, oldC = sc;
        sa = sa * ea + ca * da; ca = ca * ea - oldA * da;
        sb = sb * eb + cb * db; cb = cb * eb - oldB * db;
        sc = sc * ec + cc * dc; cc = cc * ec - oldC * dc;
      }
    }
    target.ctx.putImageData(target.frame, 0, 0, 0, 0, width, pixelHeight);
    c.drawImage(target.canvas, 0, 0, width, pixelHeight, 0, top, s.width, bottom - top);
    return {pixels:target.pixels, width, rows:pixelHeight, top, dy};
  }

  function draw(c, s, surface, shoreY) {
    const w = s.width, h = s.height;
    const zoom = scaleFor(s);
    const left = leftBank(s, zoom);
    const top = shoreY - waterline * zoom;
    const visibleBank = Math.max(0, Math.min(h, shoreY + 1));
    if (visibleBank > 0) {
      paintSky(c, s, shoreY);
      if (loaded(mansion)) {
        const width = residence.width * zoom;
        const first = wrap(residence.x - left + residence.width, course) - residence.width;
        for (let x = first * zoom; x < w; x += course * zoom) {
          c.drawImage(mansion, x, top + residence.top * zoom, width, mansionHeight() * zoom);
        }
      }
      // Cull upper transparent sky; only draw the source rows on screen.
      const nativeY = Math.max(0, -top / zoom);
      if (nativeY < waterline + 1) {
        strip(c, left, zoom, w, nativeY, waterline + 1 - nativeY, top + nativeY * zoom, (waterline + 1 - nativeY) * zoom);
      }
    }

    return river(c, s, surface, shoreY, left, zoom);
  }
  return {ready, draw, sunX, solarVisibility};
})();
