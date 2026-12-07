/* Windblown Moscow snow above the wave and slow marine snow below it. */
const JourneyParticles = (() => {
  'use strict';
  const tau = 2 * Math.PI;
  const margin = 14;
  const wrap = (value, period) => value - Math.floor(value / period) * period;
  const bounded = (value, min, max) => Math.max(min, Math.min(value, max));

  // Independent, reproducible fields. Every seed has its own fall speed,
  // orientation and current; particles keep their place as the camera dives.
  function field(seed, maximum) {
    function next() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    return Array.from({length: maximum}, () => ({
      x: next(), y: next(), weight: next(), drift: next(), phase: next() * tau,
      phase2: next() * tau, frequency: .64 + next() * .62, tilt: next() - .5,
    }));
  }

  const snow = [
    {points: field(57089, 240), spacing: 4.45e3, depth: .22, radius: .69, fall: 14, ink: '#fff6e7c2'},
    {points: field(23963, 178), spacing: 6.75e3, depth: .52, radius: 1.25, fall: 29, ink: '#fff9eae0'},
    {points: field(78157, 84), spacing: 14e3, depth: .91, radius: 2.12, fall: 48, ink: '#fff9f0e8'},
  ];
  const silt = [
    {points: field(82193, 150), spacing: 8.3e3, depth: .23, radius: .59, ink: '#f7faf5a6'},
    {points: field(39769, 112), spacing: 12.2e3, depth: .57, radius: .88, ink: '#fbfcf1b0'},
    {points: field(6939, 52), spacing: 29.9e3, depth: .88, radius: 1.12, ink: '#fffaf0bb'},
  ];
  const bubbles = field(18341, 13);

  // A few close flakes tumble past with out-of-focus edges. Small and medium
  // flakes are drawn together as simple shapes, leaving the street readable.
  function softFlake() {
    const sheet = document.createElement('canvas');
    sheet.width = sheet.height = 32;
    const c = sheet.getContext('2d');
    const glow = c.createRadialGradient(16,16,1.3,16,16,12.8);
    glow.addColorStop(0,'#fffaf4dc');
    glow.addColorStop(.49,'#fffaf2bd');
    glow.addColorStop(.73,'#fff9ee63');
    glow.addColorStop(1,'#fff8eb00');
    c.fillStyle = glow;
    c.fillRect(0,0,32,32);
    return sheet;
  }
  const closeFlake = softFlake();

  function count(layer, area, density) {
    return bounded(Math.round(area * density / layer.spacing), 1, layer.points.length);
  }
  function drawSnow(c,s,boundary,time,density,travel) {
    const w = s.width + 2*margin, h = s.height + 2*margin, area = s.width*s.height;
    for (const layer of snow) {
      const amount = count(layer,area,density), d = layer.depth;
      c.beginPath();
      for (let i=0;i<amount;i++) {
        const p=layer.points[i];
        const wind = time*(4 + d*11) * (.7+p.drift*.62);
        const eddy = Math.sin(time*(.41 + d*.3)*p.frequency + p.phase);
        const x = wrap(p.x*w - travel*d*(.8+.38*p.weight) - wind +
          eddy*(3.1+10*d) + Math.sin(time*.24+p.phase2)*4*d, w) - margin;
        const y = wrap(p.y*h + s.camera*(.22+d*.66) + time*layer.fall*(.75+.54*p.drift)
          + Math.sin(time*.86*p.frequency + p.phase2)*(1.8+4*d), h) - margin;
        if (y>boundary+17 || x < -6 || x > s.width+6) continue;
        const r = layer.radius*(.64+.76*p.weight);
        if (d>.8 && i%4===1) {
          // Pre-softened disc; no per-particle filter or gradient at runtime.
          const size = r*(2.6+.4*eddy);
          c.drawImage(closeFlake,x-size,y-size*.91,size*2,size*1.82);
        } else {
          const tilt = -.72 + p.tilt*.87 + eddy*.16;
          const rx = r*(.7+p.weight*.2), ry = r*(1.04 + .32*p.drift);
          c.moveTo(x+rx*Math.cos(tilt),y+rx*Math.sin(tilt));
          c.ellipse(x,y,rx,ry,tilt,0,tau);
        }
      }
      c.fillStyle=layer.ink;
      c.fill();
    }
  }

  function drawSilt(c,s,boundary,time,density,travel) {
    const w=s.width+2*margin, h=s.height+2*margin, area=s.width*s.height;
    for (const layer of silt) {
      const d=layer.depth, amount=count(layer,area,density);
      c.beginPath();
      for(let i=0;i<amount;i++){
        const p=layer.points[i];
        // Broad lateral currents carry tiny opaque grains. Some settle and
        // others rise slowly as eddies turn; they never fall like the flakes.
        const swirl = Math.sin(time*.31*p.frequency+p.phase);
        const x=wrap(p.x*w-travel*d*(.66+p.weight*.32) + time*(p.drift-.67)*6 +
          swirl*(4+9*d) + Math.sin(time*.16+p.phase2)*3, w)-margin;
        const y=wrap(p.y*h+s.camera*(.24+.68*d) + time*(p.drift-.49)*(5.2+3*d)
          + Math.cos(time*.39*p.frequency+p.phase2)*(2.5+3*d),h)-margin;
        if(y<boundary-17 || x < -3 || x > s.width+3)continue;
        const radius=layer.radius*(.65+.83*p.weight);
        if(d>.8 && i%3===0){
          // A broken mote rolls slowly from a sliver to a little pearly chip.
          const breadth=radius*(.63+.16*swirl), height=radius*(.65+p.drift*.43);
          c.moveTo(x-breadth,y);
          c.quadraticCurveTo(x-breadth*.85,y-height*.63,x+breadth*.13,y-height);
          c.lineTo(x+breadth,y+height*.4);
          c.quadraticCurveTo(x+breadth*.21,y+height,x-breadth,y);
        }else{
          const ry=radius*(.79+p.drift*.16);
          c.moveTo(x+radius,y);
          c.ellipse(x,y,radius,ry,0,0,tau);
        }
      }
      c.fillStyle=layer.ink;
      c.fill();
    }
  }

  function drawBubbles(c,s,boundary,time,density,travel) {
    const w=s.width+2*margin, h=s.height+2*margin;
    const amount=bounded(Math.round(s.width*s.height*density/111e3),2,bubbles.length);
    for(let i=0;i<amount;i++){
      const p=bubbles[i], d=.24+.54*p.drift;
      const x=wrap(p.x*w-travel*d+Math.sin(time*(.79+p.drift)+p.phase)*(3.5+d*3.4),w)-margin;
      const y=wrap(p.y*h+s.camera*(.31+d*.6)-time*(10+18*p.weight),h)-margin;
      if(y<boundary-17 || x < -5 || x > s.width+5)continue;
      const r=1.4+2.45*p.weight;
      c.beginPath();
      c.ellipse(x,y,r,r*1.03,.1,0,tau);
      c.strokeStyle='#eaf6ed62';c.lineWidth=.72;c.stroke();
      // The back wall is transparent; the warm upper-left arc faces daylight.
      c.beginPath();
      c.arc(x-r*.07,y-r*.04,r*.79,3.58,4.86);
      c.strokeStyle='#fff8e9c9';c.lineWidth=.85;c.stroke();
    }
  }

  function draw(c,s,surface,reducedMotion) {
    const mixed = surface > -17 && surface < s.height+17;
    // This is the same sampled crest and impact ripple used by the water paint
    // and the rider; even the soft edge of a flake clips exactly at the wave.
    const water = mixed ? JourneyEnvironment.belowSurface(s,surface) : null;
    const density = (s.mode==='intro' ? .83 : 1) * (reducedMotion ? .46 : 1);
    const time = s.time*(reducedMotion ? .32 : 1);
    const travel = s.travel*(reducedMotion ? .62 : 1);
    if(surface > -17){
      c.save();
      if(water){
        const sky = new Path2D();sky.rect(-1,-1,s.width+2,s.height+2);
        sky.addPath(water);c.clip(sky,'evenodd');
      }
      drawSnow(c,s,surface,time,density,travel);
      c.restore();
    }
    if(surface < s.height+17){
      c.save();
      if(water)c.clip(water);
      drawSilt(c,s,surface,time,density,travel);
      drawBubbles(c,s,surface,time,density,travel);
      c.restore();
    }
  }
  return {draw};
})();
