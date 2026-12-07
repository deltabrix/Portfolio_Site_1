// A few neighbours in the blue. Anatomical paths stay in animal coordinates;
// their fixed course stations move on a separate plane from Maria and her food.
const JourneyWildlife = (() => {
  'use strict';

  const tau = Math.PI * 2;
  const circuit = 8240;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const ink = {
    orca: '#386d78', orcaLight: '#447783', orcaFin: '#346571',
    orcaWhite: '#a6c8bf', orcaBelly: '#84afa9', orcaSaddle: '#72a4a5',
    whale: '#51848a', whaleShade: '#407781', whaleLight: '#87aeaa',
    whaleCrease: '#477a83', whaleEye: '#365f6b',
    ray: '#427c83', rayBack: '#538e91', rayShade: '#36737d',
    rayMark: '#91b5ad', rayLip: '#80a9a3',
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
    oval(c,-66,-.5,1.25,.8,-.25,'#315f6a');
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
    // Several long folds cross the flank diagonally; the head stays smooth.
    c.strokeStyle=ink.whaleCrease;c.lineWidth=1.05;c.lineCap='round';
    const folds=[[-22,-17,-14,3],[-12,-16,-4,5],[-2,-14,6,5],
      [8,-13,17,4],[18,-11,27,3],[28,-10,37,1],[39,-8,48,0]];
    for(const [x,y,u,v] of folds){
      c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x-1,y+6,u+1,v-6,u,v);c.stroke();
      c.beginPath();c.moveTo(x+3,y+2);c.quadraticCurveTo(x+3,y+5,x+4.6,y+7);c.stroke();
    }
    shape(c,ink.whaleShade,'M-41 9 Q-37 19 -30 24 Q-25 29 -20 28 Q-23 21 -24 16 Q-25 11 -29 9 Z');
    c.beginPath();c.moveTo(-97,5.1);c.bezierCurveTo(-83,6.3,-64,8,-52,5.7);
    c.strokeStyle=ink.whaleCrease;c.lineWidth=1.15;c.stroke();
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

  // Depth is measured from the actual water surface. The orca swims above the
  // midwater launch, the ray cruises the sunlit shelf, and the whale takes a
  // deeper course past the trench. Each is a single encounter per circuit.
  const route=[
    {at:0, shift:.48, depth:557, sweep:22, width:174, span:185, alpha:.86, paint:orca},
    {at:1830, shift:.55, depth:208, sweep:29, width:148, span:132, alpha:.84, paint:manta},
    {at:3980, shift:.43, depth:1188, sweep:48, width:221, span:222, alpha:.89, paint:spermWhale},
  ];

  function draw(c,s,surface) {
    const repeat=Math.floor(s.travel/circuit);
    const size=clamp(.69+s.width*.00029,.79,1.08);
    for(let lap=repeat-1;lap<=repeat+1;lap++) {
      for(let i=0;i<route.length;i++) {
        const animal=route[i],distance=lap*circuit+animal.at-s.travel;
        const x=s.width*.62+distance*animal.shift;
        const length=animal.width*size;
        if(x+length<0 || x-length>s.width)continue;
        const t=s.time+17*i+lap*.71;
        // The launch and play cameras see the same animal at the same depth.
        const glide=animal.sweep*Math.sin(distance*.00125+i*.83+lap*.71)
          + 6*Math.sin(t*.39+i*1.25);
        const y=surface+animal.depth+glide;
        if(y+length*.55<0 || y-length*.55>s.height)continue;
        const scale=length/animal.span;
        c.save();c.translate(x,y);c.scale(i===2?-scale:scale,scale);
        c.globalAlpha*=animal.alpha;
        animal.paint(c,t);c.restore();
      }
    }
  }
  return {draw};
})();
