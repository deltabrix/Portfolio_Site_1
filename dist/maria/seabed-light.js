// Refracted sunlight on the shallow sand, drawn between substrate and reef.
const JourneySeabedLight = (() => {
  'use strict';
  const W = 158, H = 46, samples = 16, tau = Math.PI * 2;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const studies = new Array(5);
  const clamp = x => Math.min(1, Math.max(0, x));
  function smooth(a, b, x) {
    const t = clamp((x-a)/(b-a));
    return t*t*(3-2*t);
  }
  function hash(i) {
    const n = Math.imul(i ^ (i >>> 16), 0x45d9f3b);
    return (Math.imul(n ^ (n >>> 16), 0x45d9f3b) >>> 0) / 4294967296;
  }

  // A small patch of refracted light has shared cusps. Construct the ridges
  // between irregular wavelets once, before curving and breaking their light.
  function study(id) {
    if (studies[id]) return studies[id];
    const salt = 1873 + id*619;
    const centers = [];
    for (let row=-1; row<6; row++) {
      for (let col=-1; col<8; col++) {
        const key = salt+col*39+row*233;
        centers.push([(col+.18+.68*hash(key))*25, (row+.12+.77*hash(key+11))*18]);
      }
    }
    const edges = [];
    for (let a=0; a<centers.length; a++) {
      const [ax,ay] = centers[a];
      for (let b=a+1; b<centers.length; b++) {
        const [bx,by] = centers[b];
        const x=(ax+bx)*.5, y=(ay+by)*.5, dx=bx-ax, dy=by-ay;
        const length=Math.hypot(dx,dy);
        if (length>48 || x< -18 || x>W+18 || y< -14 || y>92) continue;
        const tx=-dy/length, ty=dx/length;
        let lo=-36, hi=36;
        for (let k=0; k<centers.length && lo<hi; k++) {
          if (k===a || k===b) continue;
          const nx=centers[k][0]-ax, ny=centers[k][1]-ay;
          const dot=nx*tx+ny*ty;
          const mid=(nx*nx+ny*ny)*.5-(x-ax)*nx-(y-ay)*ny;
          if (dot>.0001) hi=Math.min(hi,mid/dot);
          else if (dot<-.0001) lo=Math.max(lo,mid/dot);
          else if (mid<0) hi=lo;
        }
        const key=salt+a*331+b*37;
        if (hi-lo<3.2 || hash(key)<.14) continue;
        const span=hi-lo, cusp=lo;
        // Some fragments retain a fork, others leave a dark gap at the cusp.
        lo+=span*.44*Math.pow(hash(key+7),3);
        hi-=span*.38*Math.pow(hash(key+29),3);
        if (hi-lo<2.8) continue;
        const bow=(hash(key+57)>.5 ? 1 : -1)*Math.min(9,span*(.15+.20*hash(key+101)));
        edges.push({x,y,tx,ty,lo,hi,span,cusp,bow,light:.39+.61*hash(key+1),phase:tau*hash(key+91)});
      }
    }
    const result={edges,phase:tau*hash(salt+2),cells:[]};
    studies[id]=result;
    return result;
  }

  function cel(id, index) {
    const patch=study(id);
    if (patch.cells[index]) return patch.cells[index];
    const tile=document.createElement('canvas');
    tile.width=W; tile.height=H;
    const g=tile.getContext('2d');
    const t=index*tau/samples, seed=patch.phase;
    g.lineCap='round'; g.lineJoin='round';
    for (const edge of patch.edges) {
      const {x,y,tx,ty,lo,hi}=edge;
      // Uneven illumination suppresses closed cells and fades the patch out
      // before its edges. Perspective compresses the folds across the sand.
      const radius=Math.hypot((x-79)/78,(y-40)/40);
      const island=.58+.27*Math.sin(x*.077+y*.035+seed+.37*Math.sin(t))
        +.15*Math.cos(y*.137-x*.044+seed*.7);
      const pulse=.65+.35*Math.cos(t+edge.phase);
      const light=(1-smooth(.42,1,radius))*smooth(.18,.79,island)*edge.light*pulse;
      if (light<.025) continue;
      g.beginPath();
      for (let k=0; k<=8; k++) {
        const at=lo+(hi-lo)*k/8;
        const bend=Math.sin(Math.PI*(at-edge.cusp)/edge.span)*edge.bow*(1+.18*Math.cos(t+edge.phase));
        const u=x+tx*at-ty*bend, v=y+ty*at+tx*bend;
        const sx=u+4.1*Math.sin(v*.107+u*.047+seed+.54*Math.sin(t))
          +2.4*Math.sin(u*.124-v*.035-seed+.77*Math.cos(t));
        const sy=2.7+.49*(v+3.9*Math.sin(u*.089+v*.061+seed+.69*Math.sin(t-.75))
          +1.5*Math.cos(v*.18-u*.061+seed+.83*Math.cos(t+.45)));
        if (k===0) g.moveTo(sx,sy); else g.lineTo(sx,sy);
      }
      g.strokeStyle='rgba(239,250,208,'+(.19*light)+')';
      g.lineWidth=2.9; g.stroke();
      g.strokeStyle='rgba(255,255,223,'+(.89*light)+')';
      g.lineWidth=.64+light*.48; g.stroke();
    }
    patch.cells[index]=tile;
    return tile;
  }

  function draw(c,s,surface,plane) {
    const depth=s.height*.5-surface;
    const day=plane.opacity*(1-smooth(750,1060,depth));
    if (day<.012 || surface>=s.height || plane.width<=0) return;
    const slots=Math.max(3,Math.round(plane.width/111));
    const step=plane.width/slots;
    const start=Math.floor((-plane.left-115)/step);
    const end=Math.ceil((s.width-plane.left+115)/step);
    let clipped=false;
    const ambient=c.globalAlpha;
    for (let i=start; i<=end; i++) {
      const key=((i%slots+slots)%slots)*107+719;
      const x=plane.left+(i+.16+.68*hash(key))*step;
      const row=hash(key+71), ground=plane.groundAt(x);
      const dist=ground-surface;
      const width=(96+73*hash(key+7))*(.85+row*.24);
      const height=width*(.16+.085*row);
      const y=ground+8+row*row*105;
      if (x+width*.5<0 || x-width*.5>s.width || y+height*.5<Math.max(0,surface)
          || y-height*.5>s.height || dist<0) continue;
      const transmission=1-.82*smooth(296,1170,dist);
      const strength=day*transmission*(.59+.17*hash(key+23));
      if (strength<.018) continue;
      if (!clipped) {
        c.save(); c.beginPath();
        c.moveTo(0,plane.groundAt(0)+.8);
        for (let px=6; px<s.width; px+=6) c.lineTo(px,plane.groundAt(px)+.8);
        c.lineTo(s.width,plane.groundAt(s.width)+.8);
        c.lineTo(s.width,s.height); c.lineTo(0,s.height); c.closePath(); c.clip();
        clipped=true;
      }
      const id=Math.floor(hash(key+5)*studies.length);
      const clock=reduced.matches ? hash(key+31) : hash(key+31)+s.time*(.24+.12*hash(key+9));
      const frame=(clock-Math.floor(clock))*samples;
      const base=Math.floor(frame), mix=frame-base;
      const left=x-width*.5, top=y-height*.5;
      c.globalAlpha=ambient*strength*(1-mix);
      c.drawImage(cel(id,base),left,top,width,height);
      if (mix>.018) {
        c.globalAlpha=ambient*strength*mix;
        c.drawImage(cel(id,(base+1)%samples),left,top,width,height);
      }
    }
    if (clipped) c.restore();
  }
  return {draw};
})();
