// Small midwater visitors, on the plane between the distant ridges and the reef.
const JourneyPelagic = (() => {
  'use strict';
  const tau = Math.PI * 2;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  const jellyInks = [
    {bell:'#e5bdca', rim:'#efdbd8', shadow:'#9a92ac', arm:'#bb9daf', thread:'#ead2d2'},
    {bell:'#b9d9d3', rim:'#e4ebd8', shadow:'#7faab1', arm:'#97bcb5', thread:'#c5dfcf'},
  ];
  const squidInks = [
    {mantle:'#cd9a88', light:'#e2b498', shade:'#997d82', fin:'#b28584', eye:'#f0d1aa', pupil:'#456570'},
    {mantle:'#b79ba4', light:'#d2b3ae', shade:'#837d92', fin:'#9e879a', eye:'#e6c8b5', pupil:'#466570'},
  ];

  const bell = new Path2D('M-20 1 C-20 -7 -14 -17 -4 -19 C6 -22 17 -15 21 -7 Q23 -2 21 1 Q18 3 15 1 Q11 4 7 2 Q3 4 -1 2 Q-5 4 -9 2 Q-13 4 -16 1 Q-18 3 -20 1 Z');
  const bellLight = new Path2D('M-16 -5 C-14 -12 -8 -17 -1 -17 C4 -18 8 -16 11 -14 C1 -16 -9 -13 -16 -5 Z');
  const bellRim = new Path2D('M-19 .5 Q-17 2 -15 0 Q-12 2.3 -9 1 Q-5 3 -1 1.4 Q3 3 7 1 Q11 2.8 15 -0.1 Q18 1.5 20.5 -.5');
  const radialLines = new Path2D('M-2 -17 Q-9 -14 -12 -7 M-1 -17 Q4 -16 9 -10');
  const folds = new Path2D('M-4 -4 C-9 -7 -7 -12 -3 -11 C-6 -10 -6.5 -7 -4 -4 M.6 -4 C4 -5 7 -7.5 6.7 -9.5 Q4 -8 2 -7');
  const tentacleEnds = [-18,-11,3,12,19];

  function jelly(c, phase, ink, movement) {
    const stroke = Math.pow(.5 + .5 * Math.cos(phase), 2) * movement;
    const breadth = 1.04 - .15 * stroke;
    const wake = Math.sin(phase - .9) * movement;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    // The margin contracts first. Filaments and the wider, folded oral arms trail the stroke.
    c.strokeStyle = ink.thread;
    for (let j = 0; j < tentacleEnds.length; j++) {
      const tip = tentacleEnds[j];
      const at = tip * breadth;
      const length = 23 + (j * 7 % 17);
      const bend = Math.sin(phase - 1.2 + .8*j) * (3.5 + j%3) * movement;
      c.lineWidth = j===1 || j===3 ? 1 : .7;
      c.beginPath();
      c.moveTo(at,0);
      c.bezierCurveTo(at + 2,8, at - 2 + bend,13, at + bend,18);
      c.quadraticCurveTo(at + 1.8*bend + wake*2,length-3,at + bend + wake*3,length);
      c.stroke();
    }
    c.fillStyle = ink.arm;
    for (let j=0; j<2; j++) {
      const at = j ? 3 : -4, tail = (j ? 1 : -2) + wake*3;
      c.beginPath();
      c.moveTo(at-2.5,0);c.quadraticCurveTo(at-4,4,at-2,8);
      c.bezierCurveTo(at+3,12,at-5,15,at-2,19);
      c.quadraticCurveTo(at+2,22,at+tail,27+j*2);
      c.bezierCurveTo(at+tail+6,22,at-.5,18,at+2,15);
      c.quadraticCurveTo(at+5,12,at+2.4,8);
      c.quadraticCurveTo(at,5,at+2,1);c.closePath();c.fill();
    }
    c.save();
    c.scale(breadth,.94+.14*stroke);
    c.fillStyle=ink.shadow;
    c.beginPath();c.ellipse(.6,.1,20.1,3.1,-.018,0,tau);c.fill();
    c.fillStyle=ink.bell;c.fill(bell);
    c.fillStyle=ink.rim;c.fill(bellLight);
    c.strokeStyle=ink.rim;c.lineWidth=1.05;c.stroke(bellRim);
    c.lineWidth=.72;c.stroke(radialLines);
    c.globalAlpha *= .67;
    c.strokeStyle=ink.shadow;c.lineWidth=.78;c.stroke(folds);
    c.restore();
  }

  // A squid advances mantle first. The paired fins grow from the pointed end;
  // the eye and two long, club-tipped feeding tentacles sit at the opposite end.
  const mantle = new Path2D('M-29 -.4 Q-27 -2 -21 -3.3 C-12 -6.1 -2 -6.7 8 -4.1 Q11 -3.4 12 -.4 Q11.9 2.2 9 4 C-2 7 -16 5.4 -24 2.1 Q-28 1.2 -29 -.4 Z');
  const mantleLight = new Path2D('M-22 -2.4 C-12 -5 -2 -5.3 6 -3.5 C-2 -3.9 -11 -3.1 -17 -1.9 Z');
  const mantleShade = new Path2D('M-22 1.3 C-11 4.3 .6 4.5 9 2.1 L9 3.5 C.7 6.4 -14 5.1 -22 1.3 Z');
  const upperFin = new Path2D('M-27 -1 C-24 -3 -19 -9 -13 -11 Q-11 -11 -11.8 -9.3 Q-14 -5 -9 -3.6 L-11 -.6 Z');
  const lowerFin = new Path2D('M-27 .7 C-23 3 -20 7.8 -14 10.2 Q-12 11 -12.8 9 Q-15 5.9 -8.5 3.3 L-10 1 Z');
  const head = new Path2D('M8 -3.3 Q11 -5.6 15 -4.6 Q17 -4.1 18 -.8 Q18.8 1 17 3.1 Q13 5.5 8.7 3.1 Z');
  const headStripe = new Path2D('M8.2 -3.8 Q10.3 -1.1 8.4 3.1');
  function squid(c, phase, ink, movement) {
    const beat = Math.sin(phase) * movement;
    c.lineCap='round';
    // Taper each short arm to a point; the two feeding arms continue beyond the crown.
    for (let j=0; j<5; j++) {
      const rootY = (j-2)*1.16;
      const bend = Math.sin(phase-.85+j*.55)*movement;
      const tipX = 25 + j*7%5;
      const tipY = (j-2)*3.35 + bend*1.8;
      c.fillStyle = j%2 ? ink.shade : ink.mantle;
      c.beginPath();
      c.moveTo(13.8,rootY-.95);
      c.bezierCurveTo(19,rootY-1.9,22,tipY-2.8,tipX,tipY-1);
      c.quadraticCurveTo(tipX+1.8,tipY+.6,tipX+3.1,tipY-.7);
      c.bezierCurveTo(tipX+1,tipY+3,21,tipY-1.2,17.2,rootY+1.3);
      c.quadraticCurveTo(15,rootY+1.7,13.8,rootY+.9);
      c.closePath();c.fill();
    }
    for (let j=0; j<2; j++) {
      const bend = Math.sin(phase-1.2+j*.68)*movement;
      const sign = j ? 1 : -1;
      const tx = 35+j*3, ty = sign*(3.8+j*1.9)+bend*2.8;
      c.strokeStyle = j ? ink.light : ink.mantle;
      c.lineWidth = 1.15;
      c.beginPath();c.moveTo(15,sign*.65);
      c.bezierCurveTo(20,sign*.3,27,ty+sign*2.7,tx,ty);c.stroke();
      c.fillStyle=ink.mantle;c.beginPath();
      c.ellipse(tx+.8,ty,2.7,1.14,sign*-.28,0,tau);c.fill();
    }
    c.save();c.scale(1,1+.14*beat);c.fillStyle=ink.fin;c.fill(upperFin);c.fillStyle=ink.shade;c.fill(lowerFin);c.restore();
    c.fillStyle=ink.mantle;c.fill(mantle);c.fill(head);
    c.fillStyle=ink.light;c.fill(mantleLight);c.fillStyle=ink.shade;c.fill(mantleShade);
    c.strokeStyle=ink.shade;c.lineWidth=.75;c.stroke(headStripe);
    c.fillStyle=ink.eye;c.beginPath();c.ellipse(13.3,-.7,2.75,2.25,-.12,0,tau);c.fill();
    c.fillStyle=ink.pupil;c.beginPath();c.ellipse(13.8,-.75,1.56,1.68,.1,0,tau);c.fill();
  }

  // Positions below are world units. Unequal station gaps leave open spans of water.
  const circuit=39400;
  const stations=[
    {at:2410, depth:405, factor:.218, squid:false, count:3, ink:0},
    {at:10620,depth:870, factor:.246, squid:true, count:4, ink:0},
    {at:21930,depth:1130,factor:.195, squid:false,count:4, ink:1},
    {at:30570,depth:340, factor:.232, squid:true, count:3, ink:1},
  ];
  // Loose vertical offsets for the medusae; a staggered formation for the squid.
  const medusae=[[-208,-123,.64],[140,-101,.79],[14,65,1.05],[-163,127,.74]];
  const school=[[-205,112,.70],[157,-108,.82],[0,25,1],[-296,-34,.78]];
  function draw(c,s,surface) {
    if(surface>s.height+18)return;
    const currentLap=Math.floor(s.travel/circuit),actorScale=s.actorScale??1;
    const move = reduced.matches ? .22 : 1;
    for(let lap=currentLap-1;lap<=currentLap+1;lap++){
      for(let i=0;i<stations.length;i++){
        const group=stations[i],z=group.factor;
        const seed=lap*2.17+i*1.71;
        const center=lap*circuit+group.at+Math.sin(seed)*235;
        const gx=s.width*.5+(center-s.travel)*z;
        if(gx < -135*actorScale || gx > s.width+135*actorScale)continue;
        const depth=group.depth+Math.sin(seed*1.79)*84;
        const gy=JourneyEnvironment.waterPlaneY(s,surface,depth,z);
        if(gy < -110*actorScale || gy>s.height+110*actorScale || gy<surface-100*actorScale)continue;
        const offsets=group.squid?school:medusae;
        const dir=(lap+i)%2===0?1:-1;
        for(let j=0;j<group.count;j++){
          const member=offsets[j],phase=s.time*(group.squid?2.85:2.25)+j*1.73+seed;
          const drift=Math.sin(s.time*(group.squid ? .48 : .31)+seed+j*.19);
          const thrust=group.squid?Math.sin(phase-.5)*7:Math.cos(phase)*2;
          const x=gx+z*actorScale*(dir*member[0]+(drift*26+thrust)*move);
          const localDepth=member[1]+(drift*(group.squid?17:28)-Math.cos(phase)*6)*move;
          const y=gy+z*actorScale*localDepth;
          const scale=z*4.45*member[2]*actorScale;
          if(x < -42*scale || x>s.width+42*scale || y < -46*scale || y>s.height+26*scale)continue;
          c.save();c.translate(x,y);
          c.rotate(group.squid ? -.13*dir + .04*drift*move : .09*dir + .045*drift*move);
          c.scale(group.squid?scale*dir:scale,scale);
          c.globalAlpha*=group.squid ? .83 : .76;
          if(group.squid)squid(c,phase,squidInks[group.ink],move);
          else jelly(c,phase,jellyInks[group.ink],move);
          c.restore();
        }
      }
    }
  }
  return {draw};
})();
