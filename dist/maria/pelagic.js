// Watercolor specimens from the same field sheet. Each row contains eight
// registered poses. The fins, bells and trailing arms move independently.
const JourneyPelagic = (() => {
  'use strict';
  const tau = Math.PI * 2;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const sheet = new Image();
  sheet.decoding = 'async';
  let loaded = false;
  const ready = new Promise(resolve => {
    sheet.onload = () => { loaded = true; resolve(); };
    sheet.onerror = resolve;
    sheet.src = 'art/play/fauna-watercolor.webp';
  });
  const sardine = {w:102,h:30,y:0};
  const moon = [{w:113,h:128,y:30},{w:124,h:126,y:158}];
  const squid = [{w:189,h:74,y:284},{w:190,h:86,y:358}];
  const butterfly = {w:111,h:91,y:444};
  const anthias = {w:95,h:49,y:535};
  const chromis = {w:90,h:44,y:584};

  function noise(seed) {
    const n = Math.imul(seed ^ (seed >>> 16), 0x45d9f3b);
    return (Math.imul(n ^ (n >>> 16), 0x45d9f3b) >>> 0)/4294967296;
  }
  function fade(distance, start, end) {
    const f = Math.min(1, Math.max(0, (distance-start)/(end-start)));
    return 1-f*f*(3-2*f);
  }
  function specimen(c,sprite,x,y,width,phase) {
    const height = width*sprite.h/sprite.w;
    const cel = Math.floor(phase*8)&7;
    c.drawImage(sheet,cel*sprite.w,sprite.y,sprite.w,sprite.h,
      x-width*.5,y-height*.5,width,height);
  }

  // Cylinder coordinates for rare encounters, projected on individual depth
  // planes. The squid travel mantle-first; the long arms trail the jet pulse.
  const circuit = 39400;
  const stations = [
    {at:2410,depth:405,z:.218,type:moon,count:3},
    {at:10620,depth:870,z:.246,type:squid,count:4},
    {at:21930,depth:1130,z:.195,type:moon,count:4},
    {at:30570,depth:340,z:.232,type:squid,count:3},
  ];
  const medusae = [[-253,-144,.67],[197,-119,.82],[6,86,1.08],[-179,170,.70]];
  const squad = [[-270,136,.72],[218,-149,.84],[0,26,1],[-321,-64,.78]];
  function draw(c,s,surface) {
    if(!loaded || surface>s.height+18) return;
    const currentLap = Math.floor(s.travel/circuit), scale = s.actorScale??1;
    const movement = reduced.matches ? .18 : 1;
    for(let lap=currentLap-1;lap<=currentLap+1;lap++) {
      for(let i=0;i<stations.length;i++) {
        const group=stations[i],seed=lap*2.17+i*1.71;
        const center=lap*circuit+group.at+Math.sin(seed)*235;
        const gx=s.width*.5+(center-s.travel)*group.z;
        if(gx< -160*scale || gx>s.width+160*scale) continue;
        const depth=group.depth+Math.sin(seed*1.79)*84;
        const gy=JourneyEnvironment.waterPlaneY(s,surface,depth,group.z);
        if(gy< -130*scale || gy>s.height+130*scale || gy<surface-90*scale) continue;
        const isSquid=group.type===squid,formation=isSquid?squad:medusae;
        const direction=(lap+i)%2===0?1:-1;
        for(let j=0;j<group.count;j++) {
          const member=formation[j];
          const phase=(j*.267+seed+s.time*(isSquid ? .65 : .45)*movement);
          const swell=Math.sin(s.time*(isSquid ? .38 : .29)+seed+j*.57);
          const jet=Math.pow(.5+.5*Math.cos(phase*tau),3);
          const x=gx+group.z*scale*(direction*member[0]+movement*(swell*31-(isSquid?direction*jet*23:0)));
          const y=gy+group.z*scale*(member[1]+movement*(swell*(isSquid?20:31)-(isSquid?0:jet*17)));
          const width=(isSquid?94:57)*member[2]*scale;
          if(x< -width*.6 || x>s.width+width*.6 || y<surface+width*.13 || y< -width*.65 || y>s.height+width*.65) continue;
          c.save(); c.translate(x,y);
          c.scale(isSquid?direction:1,1);
          c.rotate((isSquid?-.14:.055*direction)+swell*(isSquid ? .04 : .08)*movement);
          c.globalAlpha*=isSquid ? .87 : .93;
          specimen(c,group.type[(j+i)&1],0,0,width,phase);
          c.restore();
        }
      }
    }
  }

  const strata = {
    back: [[125,.25,860,1],[585,.255,800,-1],[1100,.26,970,1]],
    middle: [[245,.34,930,-1],[770,.37,835,1],[1270,.40,910,-1]],
    front: [[440,.57,1170,-1],[1115,.59,1280,1]],
  };
  function sardines(c,s,surface,plane,depthIndex,movement) {
    const [depth,rate,span,heading]=plane;
    const scale=s.actorScale??1;
    const affinity=fade(Math.abs(s.height*.5-surface-depth),245,670);
    if(affinity<.005) return;
    const cy=JourneyEnvironment.waterPlaneY(s,surface,depth,rate);
    const offset=s.travel*rate-s.time*heading*(11+9*rate)*movement+depth*.57;
    const maxRadius=100*scale;
    const first=Math.ceil((offset-span*.75-maxRadius)/span);
    const last=Math.floor((offset+s.width+maxRadius)/span);
    for(let pod=first;pod<=last;pod++) {
      const key=pod*97+depth;
      const center=pod*span+(noise(key+37)*.43+.18)*span-offset;
      const halfWidth=(37+noise(key+83)*37)*scale;
      const halfHeight=(7+noise(key+621)*8)*scale;
      const centerY=cy+(noise(key+99)-.5)*83;
      if(center+halfWidth+19*scale<0 || center-halfWidth-19*scale>s.width || centerY+halfHeight+9*scale<Math.max(surface+5,0) || centerY-halfHeight-9*scale>s.height) continue;
      c.save(); c.translate(center,centerY); c.scale(heading,1);
      c.globalAlpha*=affinity*(.59+rate*.56);
      const n=11+Math.floor(noise(key+87)*10);
      const bank=Math.sin(s.time*.58+key*.12)*movement;
      for(let j=0;j<n;j++) {
        const tick=key+j*89,u=j/(n-1),envelope=.24+.76*Math.sin(Math.PI*u);
        const x=(u*2-1)*halfWidth+(noise(tick+21)-.5)*11*scale;
        const y=(noise(tick+9)*2-1)*halfHeight*envelope+scale*(bank*(u-.5)*8+Math.sin(u*3.8+s.time*.9+key)*2*movement);
        if(centerY+y<surface+6) continue;
        const width=(11+depthIndex*3.6)*(.78+noise(tick+241)*.47)*scale;
        specimen(c,sardine,x,y,width,s.time*(.89+noise(tick+42)*.22)*movement+j*.37);
      }
      c.restore();
    }
  }

  // Butterflyfish occupy the warmer reef slopes. Anthias and chromis mill
  // around them with individual headings and separate changes in depth.
  const reefGroups=[[285,.36,1750,152],[630,.45,2280,1225]];
  const cluster=[[-36,8,44,butterfly],[14,-14,26,anthias],[46,0,24,anthias],[1,21,26,chromis],[50,18,22,chromis]];
  function reefFish(c,s,surface,group,movement) {
    const [depth,rate,span,anchor]=group, scale=s.actorScale??1;
    const affinity=fade(Math.abs(s.height*.5-surface-depth),190,560);
    if(affinity<.005) return;
    const cy=JourneyEnvironment.waterPlaneY(s,surface,depth,rate);
    const offset=s.travel*rate+s.time*10*movement-anchor;
    const margin=79*scale;
    const first=Math.ceil((offset-margin-.36*span)/span),last=Math.floor((offset+s.width+margin)/span);
    for(let station=first;station<=last;station++) {
      const key=station*211+depth;
      const gx=station*span+noise(key)*span*.36-offset,gy=cy+(noise(key+1)-.5)*104;
      if(gx+margin<0 || gx-margin>s.width || gy+52*scale<Math.max(0,surface+6) || gy-52*scale>s.height) continue;
      const count=3+Math.floor(noise(key+7)*3),groupHeading=noise(key+8)>.76?-1:1;
      for(let j=0;j<count;j++) {
        const [lx,ly,baseWidth,sprite]=cluster[j];
        const path=s.time*.35*movement+noise(key+j+105)*tau;
        const x=gx+scale*(lx*groupHeading+Math.sin(path)*7*movement);
        const y=gy+scale*(ly+(Math.cos(path*.8+j)*5+j*1.6)*movement);
        const width=baseWidth*(.89+noise(key+j+38)*.2)*scale;
        if(y<surface+width*.37 || x< -width*.5 || x>s.width+width*.5) continue;
        c.save(); c.translate(x,y); c.scale(j===3?-groupHeading:groupHeading,1);
        c.rotate(Math.cos(path)*.075*movement); c.globalAlpha*=affinity*.83;
        specimen(c,sprite,0,0,width,s.time*(j ? .9 : .69)*movement+j*.31+key*.003);
        c.restore();
      }
    }
  }
  function drawShoals(c,s,surface,layer) {
    if(!loaded || surface>s.height+18) return;
    const planes=strata[layer],movement=reduced.matches ? .18 : 1;
    const depthIndex=layer==='back'?0:layer==='middle'?1:2;
    for(const plane of planes) sardines(c,s,surface,plane,depthIndex,movement);
    if(layer==='middle') for(const group of reefGroups) reefFish(c,s,surface,group,movement);
  }
  return {ready, draw, drawShoals};
})();
