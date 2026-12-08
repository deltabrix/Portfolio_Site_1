// The reef is painted from shared world coordinates. Contours and colonies extend
// past the edges of cached strips, so camera movement never reveals a cutout edge.
const JourneyOcean = (() => {
  'use strict';

  const TAU = Math.PI * 2;
  const TILE = 512;
  const BLEED = 3;
  const BOTTOM = 766;
  const ROUTE = 17500;
  const caches = new Map();
  const wrap = (value, period) => ((value % period) + period) % period;
  const smooth = t => t * t * (3 - 2 * t);
  const unit = t => Math.max(0, Math.min(1, t));
  const mix = (a, b, t) => a + (b - a) * t;

  function noise(seed) {
    const n = Math.imul(seed ^ (seed >>> 16), 0x45d9f3b);
    return ((Math.imul(n ^ (n >>> 16), 0x45d9f3b) >>> 0) / 4294967296);
  }

  // The dive passes through an open sand channel, plate gardens, a swim-through,
  // an outer wall, then a wider fan grove. Every ledge is part of one seabed.
  const relief = [354, 324, 374, 434, 450, 389, 315, 301, 341, 407, 420,
    375, 329, 281, 311, 365, 416, 439, 391, 343, 319, 354, 390, 373, 344, 332,
    301, 316, 391, 444, 412, 374, 335, 322, 344];
  const plans = {
    // The datum is the baseline in the painted strip placed at this world
    // depth. The same apparent scale projects both axes of each plane.
    far: {rate: .12, depth: 550, datum: 250, top: 76, shift: 270, spacing: 133},
    reef: {rate: .28, depth: 1420, datum: 354, top: 24, shift: 120, spacing: 158},
    near: {rate: .48, depth: 1870, datum: 587, top: 150, shift: -178, spacing: 208},
  };

  function grade(x, layer) {
    const coordinate = x + (layer === 'near' ? 1874 : layer === 'far' ? -1500 : 0);
    const u = wrap(coordinate, ROUTE) / 500;
    const i = Math.floor(u);
    const macro = mix(relief[i], relief[(i + 1) % relief.length], smooth(u - i));
    const weathering = 7 * Math.sin(x * .016 + 1.2) + 4 * Math.sin(x * .039)
      + 11 * Math.sin(x * .005 - 2.1);
    // A reef spur is a broad shoulder followed by a more abrupt drop into sand.
    // Neighbouring spurs differ in width and height; their feet merge into the bank.
    const stride=layer==='far'?790:layer==='near'?1230:920;
    const cell=Math.floor(coordinate/stride), seed=cell*83+(layer==='near'?469:layer==='far'?797:183);
    const local=coordinate-cell*stride;
    const peak=(.31+noise(seed+6)*.34)*stride;
    const reach=local<peak?peak*.80:(stride-peak)*.71;
    const flank=Math.max(0,1-Math.abs(local-peak)/reach);
    const spur=smooth(flank)*(.54+.57*noise(seed+28));
    const ledges=spur*(4*Math.sin(x*.034)+2.8*Math.sin(x*.071)+2*Math.sin(x*.139));
    if (layer === 'far') return 277+(macro-365)*.57+weathering*.55-spur*91+ledges*.45;
    if (layer === 'near') return 622+(macro-365)*.87+weathering-spur*174+ledges;
    return macro+36+weathering*.77-spur*116+ledges*.72;
  }

  const palettes = {
    far: {
      ground:'#3c97a7', deep:'#2c809e', sand:'#71b6b3', lip:'#84c0b8',
      layer:'#4ca0ad', groove:'#3b92a4', rock:'#4da0ab', face:'#4da2ac', shadow:'#3c93a4',
      fan:['#5ca8ac','#73b2a9'], table:['#56a5ac','#74b4af','#80bdb0'],
      finger:['#5ba2b4','#7cb7bb'], grass:['#4ea6a7','#6eb1a8'],
      gold:['#5aa7a8','#72b1a6','#81b8ab'], rust:['#61a7ad','#7cb6ac'],
    },
    reef: {
      ground:'#2b8491', deep:'#136889', sand:'#a2c2af', lip:'#dbd4a4',
      layer:'#5da094', groove:'#287685', rock:'#6da18a', face:'#50908f', shadow:'#2d7582',
      fan:['#c87546','#f9ab5a'], table:['#9a656d','#d6918b','#fbbd92'],
      finger:['#8d6e92','#ce9ac0'], grass:['#3f9089','#70ad8a'],
      gold:['#b6864c','#dda458','#f7c16e'], rust:['#b4695b','#f48860'],
    },
    near: {
      ground:'#16526a', deep:'#0e405a', sand:'#488c80', lip:'#95aa86',
      layer:'#2b7377', groove:'#185165', rock:'#42817b', face:'#2d7171', shadow:'#1d5365',
      fan:['#a05360','#e78268'], table:['#765a72','#b37483','#e89c7a'],
      finger:['#705e83','#aa8db6'], grass:['#277875','#569178'],
      gold:['#937750','#c29758','#e2ae66'], rust:['#a25452','#dd6e54'],
    },
  };

  const coldWater = {
    far: {
      ground:'#306484', deep:'#204967', sand:'#4a7b92', lip:'#5d8e9b',
      layer:'#3a6d86', groove:'#2b5d7b', rock:'#43748a', face:'#396981', shadow:'#2e5b74',
      fan:['#44758c','#5d8898'], table:['#43758e','#558093','#638e97'],
      grass:['#487b93','#5c8797'], rust:['#4e7992','#5f8d9b'],
      finger:['#4a7b8f','#6b96a0'], gold:['#4c798b','#5e8892','#6f9aa2'],
    },
    reef: {
      ground:'#255371', deep:'#1b3f60', sand:'#6b98a1', lip:'#83a4ac',
      layer:'#49788d', groove:'#214966', rock:'#4c7c91', face:'#3d6a84', shadow:'#28506f',
      fan:['#5c798f','#95a2a8'], table:['#586680','#85859d','#a1a2a9'],
      grass:['#4a8089','#6e9797'], rust:['#657588','#a28e93'],
      finger:['#5d8887','#9caca0'], gold:['#647896','#8d94a7','#adb4ac'],
    },
    near: {
      ground:'#153553', deep:'#102c4a', sand:'#406a82', lip:'#6b96a0',
      layer:'#2c5870', groove:'#133452', rock:'#3a6781', face:'#2c5574', shadow:'#1f3e5c',
      fan:['#696586','#a692a5'], table:['#605c78','#8f8097','#b49d9d'],
      grass:['#4c727e','#6c949a'], rust:['#6d657c','#a5888e'],
      finger:['#708888','#aba790'], gold:['#646989','#9490a7','#baada7'],
    },
  };

  function elevation(s,surface,layer) {
    const plan=plans[layer];
    return JourneyEnvironment.waterPlaneY(s,surface,plan.depth,plan.rate)-plan.datum;
  }
  function coldFraction(s,surface) {
    return smooth(unit((s.height*.5-surface-710)/610));
  }

  function ellipse(c,x,y,rx,ry,color,angle=0) {
    c.beginPath(); c.ellipse(x,y,rx,ry,angle,0,TAU); c.fillStyle=color; c.fill();
  }
  function line(c,color,width,points) {
    c.beginPath(); c.moveTo(points[0][0],points[0][1]);
    for(let i=1;i<points.length;i++) c.lineTo(points[i][0],points[i][1]);
    c.lineWidth=width; c.strokeStyle=color; c.stroke();
  }

  function polygon(c,color,points) {
    c.beginPath();c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    c.closePath();c.fillStyle=color;c.fill();
  }

  // Lateral fans have continuous, thickening stems, forked twigs and an
  // irregular lace of connections between tips. The open water shows through.
  function fan(c,x,y,h,seed,p) {
    c.save();c.translate(x,y);c.scale(h,h);c.rotate((noise(seed+13)-.5)*.25);
    const side=noise(seed+71)>.5?1:-1;
    c.scale(side,1);c.lineCap='round';c.lineJoin='round';
    const old=p.fan[0], tip=p.fan[1];
    const rays=26,rows=10, edge=[],phase=noise(seed+83)*TAU;
    const limb=(u,t)=>{
      const a=-1.23+2.5*u;
      // Eroded crown: neighbouring ribs share lobes and split only at a few notches.
      const rim=.86+.076*Math.sin(u*19+phase)+.045*Math.sin(u*31-phase)
        -.09*Math.pow(Math.max(0,Math.cos(u*33+phase)),9);
      return [Math.sin(a)*rim*t*.83 + Math.sin(t*3.1+u*5+phase)*t*.038,
        -.082-Math.cos(a)*rim*t-.19*t*Math.sin(u*Math.PI)+Math.sin(u*7+t*4)*t*.025];
    };
    for(let j=0;j<=rays;j++)edge.push(limb(j/rays,1));
    const mesh=new Path2D();
    mesh.moveTo(-.040,.028);mesh.bezierCurveTo(-.04,-.20,edge[0][0]*.75,edge[0][1]+.13,...edge[0]);
    for(let j=1;j<edge.length;j++){
      const a=edge[j-1],b=edge[j];
      mesh.quadraticCurveTo(a[0],a[1],(a[0]+b[0])*.5,(a[1]+b[1])*.5);
    }
    const last=edge[edge.length-1];mesh.lineTo(...last);
    mesh.bezierCurveTo(last[0]*.67,last[1]+.12,.045,-.17,.052,.022);mesh.closePath();
    for(let k=2;k<=rows;k++)for(let j=0;j<rays;j++){
      const t=(k-.48)/rows,u=(j+.46+.16*Math.sin(k+j+phase))/rays,center=limb(u,t);
      const next=limb(u+.88/rays,t);
      const ww=Math.max(.006,Math.hypot(next[0]-center[0],next[1]-center[1])*(.29+.09*noise(seed+j*17+k*73)));
      const len=(.028+.013*noise(seed+k*31+j*97))*(.47+.53*t);
      const rot=(u-.5)*2.2+Math.sin(k*7+j*4+phase)*.16;
      const pts=(lateral,along)=>[center[0]+lateral*Math.cos(rot)+along*Math.sin(rot),
        center[1]+lateral*Math.sin(rot)-along*Math.cos(rot)];
      const start=pts(0,-len),top=pts(-ww*.2,len);
      mesh.moveTo(...start);mesh.bezierCurveTo(...pts(-ww*.98,-len*.40),...pts(-ww*1.04,len*.27),...top);
      mesh.bezierCurveTo(...pts(ww*.61,len*.30),...pts(ww*1.1,-len*.12),...start);mesh.closePath();
    }
    const pigment=c.createLinearGradient(0,-1.02,0,.03);
    pigment.addColorStop(0,tip);pigment.addColorStop(.64,tip);pigment.addColorStop(1,old);
    c.fillStyle=pigment;c.fill(mesh,'evenodd');
    // Supporting veins stop below the fine upper network.
    for(let j=2;j<rays;j+=4){
      const points=[];for(let k=0;k<7;k++)points.push(limb(j/rays,k*.113));
      line(c,old,.016,points);
    }
    c.beginPath();c.moveTo(-.06,.048);c.quadraticCurveTo(-.003,-.06,-.14,-.242);
    c.quadraticCurveTo(-.044,-.17,.012,-.109);c.quadraticCurveTo(.073,-.188,.166,-.23);
    c.quadraticCurveTo(.067,-.118,.061,.001);c.quadraticCurveTo(.086,.021,.126,.04);
    c.quadraticCurveTo(.051,.065,-.06,.048);c.fillStyle=old;c.fill();
    c.restore();
  }

  // The top and underside of each Acropora plate have separate relief.
  function plates(c,x,y,h,seed,p) {
    c.save();c.translate(x,y);c.scale(h,h);c.scale(noise(seed+11)>.5?1:-1,1);
    c.lineCap='round';c.lineJoin='round';
    line(c,p.table[0],.095,[[0,.1],[-.06,-.27],[.03,-.42],[.025,-.67]]);
    const levels=[[.08,-.71,.48],[-.36,-.42,.43],[.30,-.31,.36],[-.10,-.19,.32]];
    for(let j=0;j<levels.length;j++){
      const [dx,dy,base]=levels[j],r=base*(.83+.36*noise(seed+j*71));
      line(c,p.table[0],.055,[[.01,dy+.23],[dx*.68,dy+.14],[dx,dy+.012]]);
      c.beginPath();c.moveTo(dx-r,dy);
      c.bezierCurveTo(dx-r*.65,dy+.052,dx-r*.19,dy+.098,dx+r*.07,dy+.087);
      c.quadraticCurveTo(dx+r*.78,dy+.044,dx+r,dy-.018);
      c.quadraticCurveTo(dx+r*.16,dy+.016,dx-r,dy);c.fillStyle=p.table[0];c.fill();
      c.beginPath();c.moveTo(dx-r,dy);
      for(let k=0;k<=15;k++){
        const u=k/15, arc=Math.sin(Math.PI*u);
        c.lineTo(dx+r*(u*2-1),dy-arc*(.057+.032*noise(seed+k*29+j*81))+.013*Math.sin(u*14+j));
      }
      for(let k=10;k>=0;k--){
        const u=k/10;
        c.lineTo(dx+r*(u*2-1),dy+.032*Math.sin(u*Math.PI)-.015*noise(seed+k*18+j*61));
      }
      c.closePath();c.fillStyle=p.table[1];c.fill();
      for(let k=0;k<16;k++){
        const u=.07+.86*k/15;
        const position=dx+r*(2*u-1);
        const yy=dy-Math.sin(u*Math.PI)*(.041+.031*noise(seed+k*21+j*37));
        const bud=(.012+.028*noise(seed+k*137+j*91))*Math.sin(u*Math.PI);
        c.beginPath();c.moveTo(position-.011,yy+.004);
        c.quadraticCurveTo(position-.020,yy-bud,position-.004,yy-bud-.008);
        c.quadraticCurveTo(position+.008,yy-bud+.003,position+.016,yy+.004);
        c.fillStyle=k%3?p.table[1]:p.table[2];c.fill();
      }
      for(let k=0;k<8;k++){
        const u=.09+.82*noise(seed+k*65+j*37);
        const ypos=dy-Math.sin(u*Math.PI)*(.026+.035*noise(seed+k*41));
        line(c,p.table[2],.012,[[dx+r*(2*u-1),ypos],[dx+r*(2*u-1)+r*.074,ypos-.006]]);
      }
    }
    c.restore();
  }

  function fingers(c,x,y,h,seed,p) {
    c.save();c.translate(x,y);c.scale(h,h);
    for(let j=0;j<7;j++){
      const idx=[-2,2,-3,3,0,-1,1][j], u=idx/3;
      const tx=.44*u+(noise(seed+j*83)-.5)*.13, ty=-.29-(.23+.43*noise(seed+j*47))*(1-.26*Math.abs(u));
      const rx=.055+.037*noise(seed+j*21), tilt=u*.35;
      c.beginPath();c.moveTo(.13*u-.055,.065);
      c.bezierCurveTo(.21*u-.082,-.16,tx-rx-.04,ty+.17,tx-rx,ty);
      c.quadraticCurveTo(tx,ty-rx*.40,tx+rx,ty-.025*u);
      c.bezierCurveTo(tx+rx+.02,ty+.19,.2*u+.06,-.19,.14*u+.07,.07);
      c.fillStyle=j%3===0?p.finger[0]:p.finger[1];c.fill();
      ellipse(c,tx,ty-.011*u,rx,.035,p.finger[1],tilt);
      ellipse(c,tx+.007,ty+.003,rx*.66,.020,p.finger[0],tilt);
      if(j%3) {
        line(c,p.finger[0],.014,[[tx+rx*.53,ty+.085],[tx+rx*.50,ty+.16]]);
      }
    }
    c.restore();
  }

  function brain(c,x,y,h,seed,p) {
    c.save();c.translate(x,y);c.scale(h,h);
    const width=.73+.2*noise(seed+19);
    c.scale(width,1);
    const body=new Path2D('M-.72 -.04 Q-.99 -.22 -.71 -.48 Q-.72 -.67 -.46 -.71 Q-.39 -.89 -.15 -.83 Q.08 -.99 .26 -.80 Q.58 -.84 .67 -.60 Q.86 -.53 .85 -.28 Q.92 -.08 .61 .03 Q.38 .12 .07 .075 Q-.26 .16 -.52 .04 Z');
    c.fillStyle=p.gold[0];c.fill(body);c.save();c.clip(body);
    ellipse(c,-.24,-.61,.96,.43,p.gold[1],-.20);
    for(let i=0;i<5;i++)for(let j=0;j<3;j++){
      const px=-.65+i*.29+(noise(seed+j*33+i*191)-.5)*.12,py=-.75+j*.20;
      c.beginPath();c.moveTo(px-.08,py+.024);
      c.bezierCurveTo(px-.12,py-.06,px-.005,py-.105,px+.064,py-.06);
      c.bezierCurveTo(px+.142,py-.01,px+.13,py+.08,px+.056,py+.08);
      c.quadraticCurveTo(px+.006,py+.096,px+.02,py+.038);
      c.lineWidth=.020;c.strokeStyle=j===2?p.gold[1]:p.gold[2];c.stroke();
    }
    c.restore();c.restore();
  }

  function staghorn(c,x,y,h,seed,p) {
    c.save();c.translate(x,y);c.scale(h,h);c.lineCap='round';c.lineJoin='round';
    for(let j=0;j<7;j++){
      const idx=[-3,3,-2,2,0,-1,1][j];
      const tx=idx*.115+(noise(seed+j*97)-.5)*.16,ty=-.34-.58*noise(seed+j*71);
      const path=[[idx*.011,.06],[tx*.42,ty*.31],[tx*.92,ty*.64],[tx,ty]];
      line(c,p.rust[0],.072,path);line(c,p.rust[1],.042,path.slice(2));
      for(let k=0;k<3;k++){
        const u=.35+k*.17,ax=tx*(u+.1),ay=ty*u;
        const spread=(k%2?1:-1)*(.065+.087*noise(seed+j*31+k*79));
        line(c,p.rust[1],.041,[[ax,ay],[ax+spread,ay-.036],[ax+spread*1.21,ay-.116]]);
      }
    }
    c.restore();
  }

  // Stout, asymmetrical antlers with tapered branch junctions. Each fan of
  // branches has an irregular upper silhouette, like a cluster of Acropora.
  function antlers(c,x,y,h,seed,p) {
    c.save();c.translate(x,y);c.scale(h*(noise(seed+261)>.5?1:-1),h);
    const bark=p.rust[0],lit=p.rust[1];
    const branch=(a,b,d,w,tip)=>{
      c.beginPath();c.moveTo(a[0]-w,a[1]+w*.66);
      c.quadraticCurveTo(b[0]-w*.68,b[1]-.023,d[0]-w*.33,d[1]);
      c.quadraticCurveTo(d[0]+w*.06,d[1]-w*.74,d[0]+w*.35,d[1]+w*.33);
      c.quadraticCurveTo(b[0]+w*.62,b[1]+.022,a[0]+w,a[1]+w*.66);
      c.closePath();c.fillStyle=tip?lit:bark;c.fill();
    };
    const limbs=[
      [[0,.026],[-.11,-.24],[-.27,-.43],.078],
      [[-.19,-.34],[-.37,-.42],[-.48,-.62],.048],
      [[-.30,-.43],[-.46,-.45],[-.56,-.54],.029],
      [[-.38,-.50],[-.37,-.62],[-.42,-.71],.030],
      [[-.15,-.28],[-.17,-.50],[-.21,-.71],.055],
      [[-.19,-.58],[-.30,-.65],[-.31,-.77],.026],
      [[-.18,-.49],[-.10,-.60],[-.13,-.79],.034],
      [[.015,.01],[.11,-.25],[.10,-.53],.087],
      [[.08,-.35],[.00,-.53],[.032,-.75],.051],
      [[.035,-.51],[-.068,-.61],[-.071,-.73],.030],
      [[.064,-.50],[.16,-.70],[.15,-.94],.047],
      [[.136,-.72],[.06,-.80],[.088,-.90],.027],
      [[.131,-.65],[.238,-.71],[.255,-.84],.030],
      [[.080,-.26],[.33,-.34],[.39,-.55],.065],
      [[.30,-.41],[.47,-.43],[.52,-.55],.034],
      [[.30,-.42],[.28,-.57],[.33,-.68],.033],
      [[-.018,-.12],[-.25,-.12],[-.39,-.28],.053],
      [[-.24,-.17],[-.29,-.26],[-.28,-.38],.028]
    ];
    for(const [a,b,d,w] of limbs) {
      const warp=.035*(noise(seed+Math.round(700*d[1]))-.5);
      branch(a,b,[d[0]+warp,d[1]+warp],w,w<.039);
    }
    c.beginPath();c.moveTo(-.105,.065);c.quadraticCurveTo(-.049,-.14,-.111,-.23);
    c.quadraticCurveTo(-.02,-.14,.028,-.05);c.lineTo(.085,-.14);c.lineTo(.081,.025);
    c.quadraticCurveTo(.171,.05,.13,.077);c.closePath();c.fillStyle=bark;c.fill();
    c.restore();
  }

  function tuft(c,x,y,h,seed,p,time=0) {
    c.save();c.translate(x,y);c.scale(h,h);
    for(let j=-2;j<3;j++){
      const tipX=j*.17+(noise(seed+j*11)-.5)*.2+Math.sin(time+seed+j*.32)*.078;
      const tipY=-(.58+.41*noise(seed+j*37+82));
      c.beginPath();c.moveTo(j*.048-.035,.09);c.quadraticCurveTo(tipX+.04,tipY*.6,tipX,tipY);
      c.bezierCurveTo(tipX+.115,tipY*.71,tipX*.34,tipY*.30,j*.048+.035,.09);
      c.fillStyle=p.grass[j%2?0:1];c.fill();
    }
    c.restore();
  }

  function habitat(x) {
    // Distinct biomes, with long stretches of open sand between gardens.
    const routeX=wrap(x,ROUTE);
    if ((routeX>1840 && routeX<2610) || (routeX>7390 && routeX<8060) ||
        (routeX>11060 && routeX<11700) || (routeX>14770 && routeX<15550)) return 'sand';
    if ((routeX>2950 && routeX<5700) || (routeX>12100 && routeX<14500)) return 'plate';
    if (routeX>6160 && routeX<10100) return 'violet';
    return 'fan';
  }

  // Limestone buttresses are built around a single cap. Every coral's root
  // samples this same upper edge; the toe descends into the reef terrain.
  function knoll(c,x,y,w,h,seed,p,layer) {
    const crest=-.17+.28*noise(seed+183);
    const xs=[-.59,-.47,-.30,crest,.25,.40,.54,.60];
    const ys=[.20,-.30,-.72,-.98,-.88,-.60,-.25,.15];
    const localBase=grade(x,layer);
    const groundAt=dx=>grade(x+dx,layer)-localBase;
    const point=(u,v)=>[x+w*u,y+v*h+groundAt(w*u)];
    const shape=(color,coords)=>{
      const points=[];for(let j=0;j<coords.length;j+=2)points.push(...point(coords[j],coords[j+1]));
      polygon(c,color,points);
    };
    const topAt = dx=>{
      const unit=dx/w;
      let j=0;while(j<xs.length-2 && xs[j+1]<unit)j++;
      const u=Math.min(1,Math.max(0,(unit-xs[j])/(xs[j+1]-xs[j])));
      return mix(point(xs[j],ys[j])[1],point(xs[j+1],ys[j+1])[1],u);
    };
    const ridge=[];for(let j=0;j<xs.length;j++)ridge.push(xs[j],ys[j]);
    shape(p.face,[...ridge,.59,1.2,.25,1.15,0,1.2,-.29,1.2,-.60,1.2]);
    shape(p.shadow,[.25,-.88,.40,-.60,.54,-.25,.60,.15,.56,1.08,.11,.96,.17,-.15,.10,-.29]);
    shape(p.rock,[-.59,.2,-.47,-.30,-.30,-.72,crest,-.98,.25,-.88,
      .18,-.66,-.08,-.54,-.16,-.25,-.38,-.16]);
    shape(p.sand,[-.33,-.65,-.30,-.72,crest,-.98,.25,-.88,.17,-.84,crest,-.87,-.20,-.68]);
    for(let j=0;j<4;j++) {
      const u=(noise(seed+71*j)-.46)*.76,sy=topAt(w*u)+h*(.27+.2*noise(seed+j*57));
      const sx=x+w*u;line(c,p.shadow,.9,[[sx,sy],[sx-w*.073,sy+h*.06],[sx-w*.095,sy+h*.18]]);
    }
    return topAt;
  }

  // Cold-water glass sponges have an open rim and a tapering, latticed body.
  // Sea pens root their bare quill in the sediment below the feathery crown.
  function glassSponges(c,x,y,h,seed,p) {
    c.save();c.translate(x,y);c.scale(h,h);
    const stems=[[-.26,-.54,.105],[.22,-.66,.12],[-.05,-.91,.145]];
    for(const [side,tip,rad] of stems){
      const tx=side*(.76+.36*noise(seed+Math.floor(160*tip)));
      c.beginPath();c.moveTo(tx*.30-.035,.035);
      c.bezierCurveTo(tx*.40-.065,-.24,tx-rad*.68,tip+.25,tx-rad,tip);
      c.quadraticCurveTo(tx,tip-.045,tx+rad,tip-.018);
      c.bezierCurveTo(tx+rad*.60,tip+.24,tx*.42+.052,-.15,tx*.3+.036,.04);
      c.closePath();c.fillStyle=p.finger[0];c.fill();
      for(let j=1;j<6;j++){
        const u=j/6, width=rad*(1-u*.65), xx=tx*(1-u*.66), yy=tip*(1-u);
        c.beginPath();c.moveTo(xx-width*.80,yy-.018);
        c.quadraticCurveTo(xx,yy+.05,xx+width*.88,yy-.028);
        c.strokeStyle=p.finger[1];c.lineWidth=.012;c.stroke();
        line(c,p.finger[1],.010,[[xx-width*.38,yy],[xx+width*.30,yy+.095]]);
      }
      ellipse(c,tx,tip-.004,rad,.034,p.finger[1],-.09);
      ellipse(c,tx,tip-.004,rad*.72,.018,p.face,-.09);
    }
    c.restore();
  }
  function seaPens(c,x,y,h,seed,p) {
    c.save();c.translate(x,y);c.scale(h,h);c.lineCap='round';
    for(let j=0;j<3;j++){
      const lean=(j-1)*.25+.19*noise(seed+31*j), height=.64+.36*noise(seed+j*43);
      const bx=(j-1)*.095;
      c.beginPath();c.moveTo(bx,.04);c.quadraticCurveTo(bx+lean*.10,-height*.40,bx+lean,-height);
      c.strokeStyle=p.finger[0];c.lineWidth=.042;c.stroke();
      for(let k=0;k<10;k++){
        const u=.27+k*.065;
        const xx=bx+lean*u*u, yy=-height*u;
        const radius=(.024+.096*Math.sin((u-.21)*Math.PI/.8))*(1-.18*Math.abs(j-1));
        for(let side=-1;side<=1;side+=2){
          c.beginPath();c.moveTo(xx,yy+.022);
          c.quadraticCurveTo(xx+side*radius*.8,yy+.012,xx+side*radius,yy-.068-.014*k/9);
          c.quadraticCurveTo(xx+side*radius*.72,yy-.052,xx,yy-.004);
          c.fillStyle=k>7?p.gold[2]:p.gold[1];c.fill();
        }
      }
    }
    c.restore();
  }
  function riftColony(c,anchor,index,layer,p) {
    const seed=index*113+(layer==='near'?418:layer==='far'?113:251);
    const roll=noise(seed+31),size=(layer==='far'?26:layer==='reef'?58:94)*(.58+.74*noise(seed+11));
    const w=size*(1.26+1.84*noise(seed+181)),height=size*(.34+.64*noise(seed+47));
    const floor=grade(anchor,layer), top=knoll(c,anchor,floor+5,w,height,seed,p,layer);
    // Limestone outcrops give way to broken cold-water rock and silt. Whole
    // stretches stay open between isolated gardens of glass and plumose pens.
    if(roll<.30 || (habitat(anchor)==='sand' && roll<.84))return;
    const principal=roll>.65?seaPens:glassSponges;
    principal(c,anchor,top(0)+2,size*.73,seed,p);
    const side=roll>.5?1:-1;
    for(let j=1;j<4;j++){
      const dx=(j%2?side:-side)*w*(.14+.20*noise(seed+j*21));
      const h=size*(.19+.21*noise(seed+j*37)),xx=anchor+dx;
      const y=Math.min(top(dx)+2,grade(xx,layer)+2);
      (j%2?glassSponges:seaPens)(c,xx,y,h,seed+j*71,p);
    }
  }

  function colony(c,anchor,index,layer,p) {
    const seed=index*311+({near:73,reef:401,far:853})[layer];
    const zone=habitat(anchor), roll=noise(seed+77);
    if(zone==='sand' && roll>.28)return;
    const scale=zone==='sand'?.45:1;
    const size={far:27,reef:64,near:104}[layer]*scale*(.48+.92*noise(seed+83));
    const width=size*(1.5+1.62*noise(seed+203)),height=size*(.24+.47*noise(seed+379));
    const floor=grade(anchor,layer);
    const stoneTop=knoll(c,anchor,floor+6,width,height,seed,p,layer);
    if(roll>.48 && layer!=='far'){
      const dx=width*(noise(seed+69)>.5?.48:-.5), wx=anchor+dx, ww=width*.45;
      const top=knoll(c,wx,grade(wx,layer)+5,ww,height*.62,seed+81,p,layer);
      brain(c,wx,top(0)+3,size*.21,seed+87,p);
    }
    if(zone==='sand') {
      if(roll>.12)tuft(c,anchor-.012*width,stoneTop(0)+1,size*.64,seed,p);
      return;
    }
    const silhouette=layer==='far';
    const jsize=size*(silhouette?.79:1);
    // Regional families set the shape of the garden; individual spurs have
    // both broad and open forms and alternate silhouettes rather than stamps.
    const dominant=zone==='plate'?[plates,plates,antlers,fan]:
      zone==='violet'?[fingers,antlers,plates,fan]:[fan,antlers,plates,antlers];
    const specimen=silhouette?(roll>.5?plates:brain):dominant[Math.floor(roll*4)];
    specimen(c,anchor,stoneTop(0)+Math.min(6,jsize*.06),jsize,seed,p);
    const n=silhouette?2:5+Math.floor(noise(seed+173)*6);
    const satellites=zone==='plate'?[plates,brain,plates,tuft,staghorn]:
      zone==='violet'?[fingers,brain,staghorn,tuft,plates]:[brain,staghorn,fingers,tuft,plates];
    for(let j=0;j<n;j++){
      const u=(j%2?1:-1)*(.12+.38*noise(seed+83*j+69));
      const dx=width*u, wx=anchor+dx;
      const h=jsize*(.18+.37*noise(seed+j*57));
      const y=Math.min(grade(wx,layer)+3,stoneTop(dx)+2);
      const plant=satellites[Math.floor(noise(seed+j*121+31)*satellites.length)];
      plant(c,wx,y,plant===brain?h*.74:h,seed+j*31,p);
    }
  }

  // Small colonies shelter in the lee of selected large spurs. Plating coral
  // spreads along the slope while the upright colonies take the exposed lip.
  function reefFringe(c,anchor,index,layer,p) {
    const seed=index*197+(layer==='near'?533:295);
    const zone=habitat(anchor),abundance=noise(seed+9);
    if(zone==='sand'||abundance<.27)return;
    const x=anchor+(noise(seed+33)>.5?1:-1)*(52+noise(seed+71)*37);
    const h=(layer==='near'?53:41)*(.64+.68*noise(seed+109));
    const w=h*(1.48+.54*noise(seed+398));
    const crest=knoll(c,x,grade(x,layer)+5,w,h*.38,seed,p,layer);
    const specimens=zone==='violet'?[fingers,seaPens,fingers,staghorn]:
      zone==='plate'?[plates,brain,plates,antlers]:[antlers,fingers,plates,staghorn];
    for(let j=0;j<4;j++){
      const u=(j-1.54)*.275+(noise(seed+j*43)-.5)*.065;
      const dx=u*w;
      const height=h*(.30+.48*noise(seed+j*121))*(j===1?1.34:1);
      specimens[j](c,x+dx,Math.min(crest(dx)+2,grade(x+dx,layer)+2),height,seed+j*59,p);
    }
  }

  const arches=[1280,5300,10440,15870];
  function swimThrough(c,left,right,p) {
    for(const location of arches){
      const first=Math.floor((left-location-490)/ROUTE);
      const last=Math.ceil((right-location+50)/ROUTE);
      for(let k=first;k<=last;k++){
        const x=location+k*ROUTE,w=location===5300?358:location===10440?288:259;
        if(x-26>right || x+w+30<left)continue;
        const h=location===5300?125:location===15870?68:91;
        const l=grade(x,'reef')+9,r=grade(x+w,'reef')+9;
        const top=Math.min(l,r)-h;
        const stone=new Path2D();
        stone.moveTo(x-22,l+12);
        stone.bezierCurveTo(x+w*.05,l-12,x+w*.13,top+38,x+w*.22,top+29);
        stone.quadraticCurveTo(x+w*.28,top+12,x+w*.37,top+11);
        stone.quadraticCurveTo(x+w*.45,top+5,x+w*.48,top+11);
        stone.bezierCurveTo(x+w*.52,top+6,x+w*.55,top-8,x+w*.59,top-7);
        stone.quadraticCurveTo(x+w*.68,top-11,x+w*.74,top+2);
        stone.lineTo(x+w*.80,top+4);stone.lineTo(x+w*.85,top+18);
        stone.bezierCurveTo(x+w*.87,top+37,x+w*.92,r-16,x+w+25,r+15);
        stone.lineTo(x+w*.68,Math.max(l,r)+18);
        stone.quadraticCurveTo(x+w*.73,top+59,x+w*.655,top+47);
        stone.quadraticCurveTo(x+w*.63,top+34,x+w*.577,top+38);
        stone.quadraticCurveTo(x+w*.545,top+45,x+w*.52,top+41);
        stone.quadraticCurveTo(x+w*.46,top+29,x+w*.41,top+46);
        stone.quadraticCurveTo(x+w*.355,top+47,x+w*.301,top+62);
        stone.quadraticCurveTo(x+w*.26,top+76,x+w*.239,Math.max(l,r)+14);
        stone.closePath();c.fillStyle=p.shadow;c.fill(stone);c.save();c.clip(stone);
        polygon(c,p.face,[x-30,l+20,x+w*.22,top+22,x+w*.59,top-15,x+w*.77,top-12,x+w*.86,top+23,
          x+w*.80,top+47,x+w*.81,top+67,x+w*.75,r+6,x+w*.72,r+14,x+w*.69,top+44,x+w*.53,top+28,
          x+w*.38,top+40,x+w*.32,top+57,x+w*.237,top+55,x+w*.11,l-2]);
        polygon(c,p.rock,[x-19,l+9,x+w*.17,top+28,x+w*.37,top+8,x+w*.60,top-16,x+w*.77,top-9,
          x+w*.86,top+16,x+w*.73,top+13,x+w*.66,top+19,x+w*.57,top+15,x+w*.48,top+24,
          x+w*.39,top+29,x+w*.31,top+36,x+w*.30,top+42,x+w*.20,top+42]);
        polygon(c,p.sand,[x+w*.19,top+37,x+w*.375,top+8,x+w*.58,top-16,x+w*.75,top-12,x+w*.81,top+3,
          x+w*.66,top+.8,x+w*.59,top-2,x+w*.51,top+11,x+w*.48,top+16,x+w*.39,top+17]);
        line(c,p.shadow,2,[[x+w*.77,top+18],[x+w*.74,top+32],[x+w*.76,top+44],[x+w*.73,top+61]]);
        line(c,p.layer,2,[[x+w*.58,top+18],[x+w*.52,top+24],[x+w*.47,top+24]]);
        c.restore();
        if(location===10440 || location===15870) {
          glassSponges(c,x+w*.62,top-3,22,location+41,p);
          seaPens(c,x+w*.36,top+16,15,location+93,p);
          continue;
        }
        brain(c,x+w*.615,top-4,18,location+26,p);
        antlers(c,x+w*.69,top-1,26,location+81,p);
        tuft(c,x+w*.33,top+18,16,location+71,p);
        plates(c,x+w*.39,top+13,27,location,p);
      }
    }
  }

  function sandDepth(x,layer) {
    const bowl=smooth((1+Math.sin(x*.0064+.7*Math.sin(x*.002)+.6))/2);
    return (layer==='far'?6:9)+bowl*(layer==='far'?8:40)+2.2*Math.sin(.024*x)+1.3*Math.sin(.061*x);
  }

  // Channels collect fine sand and ripples. On adjacent spurs, fractured
  // limestone terraces keep their faces and cracks in the local slope.
  function bankFaces(c,left,right,layer,p) {
    const stride=layer==='far'?204:131;
    for(let i=Math.floor((left-275)/stride);i<=Math.ceil((right+24)/stride);i++){
      const seed=i*149+(layer==='near'?218:layer==='reef'?39:817);
      const x=i*stride+noise(seed+67)*stride*.72,base=grade(x,layer);
      const reach=(.75+noise(seed+17)*1.07)*stride;
      const deep=(layer==='near'?96:52)*(.46+.91*noise(seed+77));
      const faceY=u=>grade(x+u*reach,layer)+sandDepth(x+u*reach,layer);
      if(noise(seed+19)>.17){
        const shape=(color,arr)=>{
          const xy=[];for(let j=0;j<arr.length;j+=2){const u=arr[j];xy.push(x+reach*u,faceY(u)+deep*arr[j+1]);}
          polygon(c,color,xy);
        };
        // A slab breaks out of the same long wall; the dark rock behind it
        // stays connected from one outcrop to the next.
        shape(p.groove,[0,.13,.18,-.02,.51,.02,.66,-.09,.94,.06,.82,.18,.69,.21,.63,.41,
          .51,.46,.43,.63,.27,.64,.20,.9,.12,.64,.14,.37]);
        shape(p.layer,[0,.12,.18,-.02,.51,.02,.66,-.09,.94,.06,.69,.10,.47,.15,.21,.12,.13,.23]);
        if(layer!=='far'&&noise(seed+141)>.43){
          shape(p.face,[.085,.19,.2,.13,.43,.16,.32,.33,.29,.50,.22,.55,.18,.40,.11,.39]);
          shape(p.groove,[.40,.77,.66,.61,.82,.59,.73,.72,.58,.75,.51,.85]);
        }
      }
      if(layer==='far')continue;
      for(let k=0;k<7;k++){
        const xx=x+reach*noise(seed+k*17+26);
        const len=(10+noise(seed+k*51)*37)*(layer==='near'?1.1:.82);
        const depth=sandDepth(xx,layer),dd=(.14+.66*noise(seed+k*47))*depth;
        const y=grade(xx,layer)+dd;
        c.beginPath();c.moveTo(xx,y);
        c.bezierCurveTo(xx+len*.32,y+.6,xx+len*.55,grade(xx+len*.55,layer)+dd-2.9,
          xx+len,grade(xx+len,layer)+dd-1.3);
        c.strokeStyle=k%3?p.layer:p.lip;c.lineWidth=k%3?.85:1.04;c.stroke();
      }
      // Discrete gravel bars remain lower contrast than the coral crown.
      if(noise(seed+21)>.51){
        for(let k=0;k<7;k++){
          const xx=x+noise(seed+k*89)*reach*.72;
          const y=grade(xx,layer)+sandDepth(xx,layer)*(.35+.25*noise(seed+k*81));
          const r=(2+noise(seed+k*27)*7)*(layer==='near'?1.12:.7);
          ellipse(c,xx,y,r,r*.29,p.layer,-.14);
          c.beginPath();c.moveTo(xx-r,y);c.quadraticCurveTo(xx-r*.52,y-r*.86,xx+r*.42,y-r*.32);
          c.quadraticCurveTo(xx+r*.45,y-r*.03,xx-r,y);c.fillStyle=p.rock;c.fill();
        }
      }
    }
  }

  function buildTile(layer,index,cold=false) {
    const plan=plans[layer], p=(cold?coldWater:palettes)[layer];
    const left=index*TILE-BLEED,right=(index+1)*TILE+BLEED;
    const canvas=document.createElement('canvas');
    canvas.width=TILE+BLEED*2;canvas.height=BOTTOM-plan.top;
    const c=canvas.getContext('2d');
    c.translate(-left,-plan.top);
    const first=Math.floor((left-210)/plan.spacing), last=Math.ceil((right+210)/plan.spacing);
    // Paint neighbouring nursery patches first, so the larger corals naturally
    // overlap them even where a patch crosses a cached-strip boundary.
    if(layer!=='far')for(let i=first;i<=last;i++){
      const x=i*plan.spacing+noise(i*39+64)*plan.spacing*.72;
      reefFringe(c,x,i,layer,p);
    }
    for(let i=first;i<=last;i++){
      const x=i*plan.spacing+noise(i*39+64)*plan.spacing*.72;
      // A species belongs to its outcrop. Depth changes the illumination of
      // that individual, never its alpha. Cold-water gardens are physically
      // concentrated on the lowest plane, with occasional refuges on the shelf.
      const riftGarden=layer==='near' ? habitat(x)!=='plate' || noise(i*279+43)>.72
        : layer==='reef' && (habitat(x)==='sand' || noise(i*151+73)>.88);
      if(riftGarden)riftColony(c,x,i,layer,p);else colony(c,x,i,layer,p);
    }
    if(layer==='reef')swimThrough(c,left,right,p);

    // Sample *beyond* this tile on the same world grid as its neighbours.
    const a=Math.floor((left-24)/8)*8,b=Math.ceil((right+24)/8)*8;
    const fillBelow=(depth,color) => {
      c.beginPath();c.moveTo(a,BOTTOM+2);
      for(let x=a;x<=b;x+=8)c.lineTo(x,grade(x,layer)+depth(x));
      c.lineTo(b,BOTTOM+2);c.closePath();c.fillStyle=color;c.fill();
    };
    fillBelow(()=>0,p.sand);
    fillBelow(x=>sandDepth(x,layer)*.61,p.rock);
    fillBelow(x=>sandDepth(x,layer)*.89,p.layer);
    const thickness=x=>sandDepth(x,layer)+9+3*Math.sin(x*.014);
    const mantle=c.createLinearGradient(0,layer==='near'?450:250,0,BOTTOM);
    mantle.addColorStop(0,p.ground);mantle.addColorStop(1,p.deep);
    fillBelow(thickness,mantle);
    bankFaces(c,left,right,layer,p);
    if(layer!=='far'){
      for(let i=Math.floor((left-110)/64);i<=Math.ceil(right/64);i++){
        const x=i*64+noise(i*13)*31;
        const y=grade(x,layer),width=8+noise(i*97+43)*60;
        // Sand glints hug the same local contour rather than float on a flat backdrop.
        const top=y+1.1;
        c.beginPath();c.moveTo(x,top);c.quadraticCurveTo(x+width*.53,grade(x+width*.53,layer)+1.5,x+width,grade(x+width,layer)+1);
        c.strokeStyle=p.lip;c.lineWidth=1.35;c.stroke();
        if(noise(i+909)>.35){
          c.beginPath();c.moveTo(x,y+14);c.bezierCurveTo(x+width*.3,y+22,x+width*.65,grade(x+width,layer)+18,x+width,grade(x+width,layer)+21);
          c.strokeStyle=p.groove;c.lineWidth=1.8;c.stroke();
        }
        for(let j=0;j<3;j++) {
          const px=x+noise(i*11+j*103)*54,dep=5+noise(i+j*73)*57;
          ellipse(c,px,grade(px,layer)+dep,1+noise(i+j*83)*3,.65+noise(i+j*43),j%2?p.rock:p.groove);
        }
      }
    }
    return canvas;
  }

  // The two cached colour keys have the exact same coverage, including every
  // branch. Interpolate premultiplied colour so the far ridge can only show
  // through actual gaps in the fan. Keep each mixed strip while it scrolls.
  function strip(entry,layer,index,amount) {
    if(amount<1&&!entry.warm)entry.warm=buildTile(layer,index);
    if(amount>0&&!entry.cold)entry.cold=buildTile(layer,index,true);
    if(amount===0)return entry.warm;
    if(amount===1)return entry.cold;
    if(!entry.mix){
      entry.mix=document.createElement('canvas');
      entry.mix.width=entry.warm.width;entry.mix.height=entry.warm.height;
    }
    if(entry.amount!==amount){
      const g=entry.mix.getContext('2d');
      g.globalCompositeOperation='copy';g.globalAlpha=1-amount;g.drawImage(entry.warm,0,0);
      g.globalCompositeOperation='lighter';g.globalAlpha=amount;g.drawImage(entry.cold,0,0);
      entry.amount=amount;
    }
    return entry.mix;
  }
  function prepareStrip(cache,layer,first,last,blend,depth) {
    const plan=plans[layer];
    if(plan.prefetch || typeof requestIdleCallback!=='function')return;
    // A first-time canvas paint is more expensive than a blit. Use idle time
    // on the launch shelf and on approach to the next strip for one colour key
    // at a time. Browsers without idle scheduling use the regular draw path.
    let target=last+1,cold=blend===1;
    if(blend===0 && depth>625) {
      for(let i=first;i<=last;i++)if(!cache.get(i)?.cold){target=i;cold=true;break;}
    } else if(blend===1 && depth<1400) {
      for(let i=first;i<=last;i++)if(!cache.get(i)?.warm){target=i;cold=false;break;}
    }
    const key=cold?'cold':'warm';
    if(cache.get(target)?.[key]){
      if(target!==last+1||blend===0||blend===1||cache.get(target).cold)return;
      cold=true;
    }
    plan.prefetch=requestIdleCallback(deadline=>{
      plan.prefetch=0;
      if(deadline.timeRemaining()<8 || !cache.has(last))return;
      if(!cache.has(target))cache.set(target,{});
      const entry=cache.get(target),tone=cold?'cold':'warm';
      if(!entry[tone])entry[tone]=buildTile(layer,target,cold);
    });
  }
  function drawStratum(c,s,surface,layer,amount) {
    const plan=plans[layer],vertical=elevation(s,surface,layer);
    if(vertical+plan.top>s.height)return;
    if(!caches.has(layer))caches.set(layer,new Map());
    const cache=caches.get(layer), offset=s.travel*plan.rate+plan.shift;
    const first=Math.floor(offset/TILE), last=Math.floor((offset+s.width)/TILE);
    // Quantisation bounds the compositing error to <1 colour level and keeps
    // a steady-depth glide on the simple cached blit path.
    const blend=Math.round(amount*255)/255;
    for(let i=first;i<=last;i++){
      if(!cache.has(i))cache.set(i,{});
      const tile=strip(cache.get(i),layer,i,blend);
      c.drawImage(tile,i*TILE-offset-BLEED,vertical+plan.top);
    }
    for(const key of cache.keys())if(key<first-1||key>last+1)cache.delete(key);
    prepareStrip(cache,layer,first,last,blend,s.height*.5-surface);
    if(vertical+BOTTOM<s.height) {
      // Use the same blended bottom row as the tile to avoid a colour seam in
      // very tall viewports, including 21:9 and landscape split-screen.
      const tile=strip(cache.get(first),layer,first,blend);
      c.drawImage(tile,BLEED,tile.height-1,1,1,0,vertical+BOTTOM-1,s.width,s.height-vertical-BOTTOM+2);
    }
  }

  const scarps=[
    {rate:.055,depth:350,lift:125,shift:290},
    {rate:.085,depth:550,lift:82,shift:670},
  ];
  // Behind the reef, a long scarp folds into a canyon. Its distant silhouettes
  // use a slower scroll and a separate vertical projection from the near bench.
  function distantScarp(c,s,surface) {
    const depth=s.height*.5-surface, visibility=smooth(unit((depth-205)/570));
    if(visibility<.002)return;
    const reliefAt=x=>35*Math.sin(x*.0025)+19*Math.sin(x*.0057+.7)+
      13*Math.sin(x*.012+.8)+6*Math.sin(x*.028);
    c.save();c.globalAlpha*=visibility;
    for(let band=0;band<2;band++){
      const plane=scarps[band],off=s.travel*plane.rate+plane.shift;
      const origin=JourneyEnvironment.waterPlaneY(s,surface,plane.depth,plane.rate)-plane.lift;
      const a=Math.floor(off/12)*12-12,b=off+s.width+18;
      const crest=x=>origin+reliefAt(x)*(.78+band*.27);
      c.beginPath();c.moveTo(-18,s.height+2);
      for(let x=a;x<=b;x+=12)c.lineTo(x-off,crest(x));
      c.lineTo(b-off,s.height+2);c.closePath();
      const paint=c.createLinearGradient(0,origin-63,0,origin+275);
      paint.addColorStop(0,band?'rgba(44,109,131,.62)':'rgba(60,140,156,.48)');
      paint.addColorStop(1,band?'rgba(36,97,124,.07)':'rgba(44,121,148,0)');
      c.fillStyle=paint;c.fill();
      if(band){
        for(let i=Math.floor((off-140)/150);i<=Math.ceil((off+s.width)/150);i++){
          const x=i*150+32*noise(i*43),w=24+noise(i*61)*76,y=crest(x);
          polygon(c,'rgba(91,156,161,.21)',[x-off,y,x+w*.33-off,crest(x+w*.33)+1,
            x+w-off,crest(x+w)+1,x+w*.45-off,crest(x+w*.45)+6,x+w*.21-off,y+13]);
        }
      }
    }
    c.restore();
  }

  // Forked tails and the little lateral flash are pre-painted. One small blit
  // per fish leaves room for dense, coherent schools on the mobile canvas.
  const sardines = (() => {
    const plate=document.createElement('canvas');
    const sw=42,sh=17;plate.width=sw*6;plate.height=sh*4;
    const g=plate.getContext('2d');
    const tones=[['#487d90','#8abcb7'],['#347a93','#a1cebf'],
      ['#588795','#a2bbc0'],['#517b8d','#a6b8c1']];
    for(let tint=0;tint<tones.length;tint++){
      for(let dir=0;dir<2;dir++)for(let beat=0;beat<3;beat++){
        g.save();g.translate((dir*3+beat+.5)*sw,(tint+.5)*sh);
        g.scale(dir?-1:1,1);
        const shade=tones[tint][0],flash=tones[tint][1];
        const tail=2.7+beat*1.03;
        g.fillStyle=shade;g.beginPath();g.moveTo(9,-.75);g.lineTo(17,-tail);
        g.lineTo(14.4,0);g.lineTo(17,tail-.4);g.lineTo(8,1.1);g.closePath();g.fill();
        g.beginPath();g.moveTo(-16,.35);g.quadraticCurveTo(-13,-3.8,-7,-3.8);
        g.quadraticCurveTo(-.6,-4.2,5,-1.8);g.lineTo(11,-.25);
        g.quadraticCurveTo(4,1.9,-2,3.1);g.quadraticCurveTo(-10,4,-16,.35);
        g.closePath();g.fill();
        g.fillStyle=flash;g.beginPath();g.moveTo(-13,.8);g.quadraticCurveTo(-3,1.7,8,-.35);
        g.quadraticCurveTo(1,2.6,-6,2.8);g.quadraticCurveTo(-10,2.8,-13,.8);g.fill();
        g.restore();
      }
    }
    return plate;
  })();
  const schools = {
    back:[
      {depth:125,rate:.25,span:860,tint:0},
      {depth:585,rate:.255,span:720,tint:1},
      {depth:1100,rate:.26,span:930,tint:2}
    ],
    middle:[
      {depth:245,rate:.34,span:910,tint:1},
      {depth:770,rate:.37,span:805,tint:0},
      {depth:1270,rate:.40,span:885,tint:3}
    ],
    front:[
      {depth:440,rate:.57,span:1120,tint:1},
      {depth:1115,rate:.59,span:1240,tint:2}
    ]
  };
  function shoals(c,s,surface,planes) {
    const cameraDepth=s.height*.5-surface,actorScale=s.actorScale??1;
    for(const plane of planes){
      const {depth,rate,span,tint}=plane;
      const affinity=1-smooth(unit((Math.abs(cameraDepth-depth)-260)/430));
      if(affinity<.003)continue;
      const drift=(tint%2?1:-1)*(12+12*rate),dir=drift>0?0:1;
      const cy=JourneyEnvironment.waterPlaneY(s,surface,depth,rate);
      const offset=s.travel*rate+s.time*drift+depth*.57;
      // The station and formation centre stay in world coordinates. Only the
      // individual fish and their distances from that centre use cast scale.
      const margin=81*actorScale;
      const first=Math.ceil((offset-.43*span-65-margin)/span);
      const last=Math.floor((offset+s.width+margin)/span);
      c.save();c.globalAlpha*=affinity*(.62+rate*.48);
      for(let pod=first;pod<=last;pod++){
        const key=pod*97+depth;
        const lead=pod*span+noise(key+37)*span*.43-offset;
        const n=9+Math.floor(noise(key+87)*13);
        const spread=55+noise(key+83)*75,centerX=lead+spread*.5;
        const height=10+noise(key+621)*11,centerY=cy+(noise(key+99)-.5)*81;
        const halfX=(spread*.5+16)*actorScale,halfY=(height+12)*actorScale;
        if(centerX+halfX<0 || centerX-halfX>s.width || centerY+halfY<0 || centerY-halfY>s.height)continue;
        const bank=Math.sin(s.time*.49+key*.12)*4;
        for(let i=0;i<n;i++){
          const tick=key+i*89,u=i/(n-1);
          const x=centerX+((u-.5)*spread+(noise(tick+21)-.5)*9)*actorScale;
          if(x< -15*actorScale||x>s.width+15*actorScale)continue;
          const taper=.31+.69*Math.sin(Math.PI*u);
          const y=centerY+((noise(tick+9)*2-1)*height*taper+bank*(u-.35)
            +3.2*Math.sin(u*4.9+s.time*.72+key)+Math.sin(s.time*1.7+i)*1.2)*actorScale;
          const w=(8+rate*14)*(.72+.43*noise(tick+241))*actorScale,h=w*17/42;
          const beat=Math.floor(s.time*5.7+i*.71)%3;
          c.drawImage(sardines,(dir*3+beat)*42,tint*17,42,17,x-w*.5,y-h*.5,w,h);
        }
      }
      c.restore();
    }
  }

  function seabed(c,s,surface) {
    // Stops are absolute world depths. The top of a deep viewport receives
    // light from a shallower water column than its bottom, even at the floor.
    const water=c.createLinearGradient(0,surface-7,0,surface+2110);
    const stops=[[0,'#c1d9c6'],[.026,'#91d4c5'],[.085,'#5ac9c2'],
      [.19,'#36b2bb'],[.33,'#2796ac'],[.48,'#247c9d'],[.63,'#24668b'],
      [.79,'#205077'],[1,'#1a3c5f']];
    for(const [at,color] of stops)water.addColorStop(at,color);
    c.fillStyle=water;c.fillRect(0,Math.max(0,surface-12),s.width,s.height+15);
    const cold=coldFraction(s,surface);
    distantScarp(c,s,surface);
    drawStratum(c,s,surface,'far',cold);
    JourneyWildlife.draw(c,s,surface);
    JourneyPelagic.draw(c,s,surface);
    shoals(c,s,surface,schools.back);
    drawStratum(c,s,surface,'reef',cold);
    shoals(c,s,surface,schools.middle);
  }

  function foreground(c,s,surface) {
    const cold=coldFraction(s,surface);
    drawStratum(c,s,surface,'near',cold);
    shoals(c,s,surface,schools.front);
    if(cold>=1)return;
    const p=plans.near,offset=s.travel*p.rate+p.shift;
    const y0=elevation(s,surface,'near');
    const first=Math.floor((offset-60)/273),last=Math.ceil((offset+s.width+60)/273);
    c.save();c.globalAlpha*=1-cold;
    for(let i=first;i<=last;i++){
      const wx=i*273+noise(i*47)*90;
      const y=y0+grade(wx,'near')+3;
      if(y-57>s.height||y<0||habitat(wx)==='sand')continue;
      tuft(c,wx-offset,y,27+noise(i*163+72)*28,i,palettes.near,s.time*.92);
    }
    c.restore();
  }

  return {seabed,foreground};
})();
