/* Winter Moscow, drawn in river coordinates. Zero is the foot of the quay.
 * The palace, streets, lights, masonry and tree roots share the same ground.
 * Both scrolling planes are painted into bounded, guttered tiles on demand.
 */
const JourneyShore = (() => {
  'use strict';
  const span = 8192;
  const tileSize = 512;
  const artworkHeight = 318;
  const pad = 3;
  const tau = 2 * Math.PI;
  const clamp = (n, low, high) => Math.max(low, Math.min(n, high));
  const mod = (n, period) => ((n % period) + period) % period;
  const random = n => mod(Math.sin(n * 78.233 + 19.17) * 43758.54, 1);
  const ease = n => { const t = clamp(n, 0, 1); return t * t * (3 - 2 * t); };
  const band = (x, start, end, edge) => ease((x - start) / edge) * ease((end - x) / edge);
  const ink = {
    light: '#f6deb8', gold: '#d7a564', shadow: '#765d70', eave: '#776770',
    brick: '#b77970', brickLight: '#cd8d77', brickShade: '#956476',
    roof: '#708780', roofLight: '#91aaa0', roofShade: '#526d73',
    snow: '#f0dcce', snowShade: '#c8bdc3', granite: '#b9a3a4',
    stone: '#dbb89e', stoneLight: '#f1d3ae', stoneShade: '#bc9992',
  };
  function polygon(c, color, points) {
    c.beginPath(); c.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
    c.closePath(); c.fillStyle = color; c.fill();
  }
  function line(c, color, width, x1, y1, x2, y2) {
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
    c.strokeStyle = color; c.lineWidth = width; c.stroke();
  }
  function box(c, color, x, y, w, h) {
    c.fillStyle = color; c.fillRect(x, y, w, h);
  }
  function ellipse(c, color, x, y, rx, ry) {
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, tau); c.fillStyle = color; c.fill();
  }
  function arch(c, color, x, base, w, h) {
    const r = w / 2, y = base - h + r;
    c.beginPath(); c.moveTo(x-r,base); c.lineTo(x-r,y);
    c.arc(x,y,r,Math.PI,0); c.lineTo(x+r,base);
    c.closePath(); c.fillStyle = color; c.fill();
  }
  function star(c, x, y, r) {
    const points = [];
    for (let i=0;i<10;i++) {
      const a=-Math.PI/2+i*Math.PI/5, radius=i%2?r*.42:r;
      points.push(x+radius*Math.cos(a),y+radius*Math.sin(a));
    }
    polygon(c,'#d69963',points);
  }

  const bridge = {left: 1720, right: 2314};
  function quayTop(x) {
    const u=mod(x,span);
    // The road climbs before the bridge abutment and leaves at the same grade.
    const rise=band(u,bridge.left-220,bridge.right+210,248);
    return -14-3*Math.cos(u*tau/span*7)-55*rise;
  }
  function ground(x) {
    const u=mod(x,span);
    return quayTop(u)-9 - 4*Math.sin(u*tau/span*8) -
      20*band(u,span-400,span+300,300) - 20*(1-ease(u/720)) -
      13*band(u,3060,4180,310);
  }
  function ridge(c, left, right, heightAt, color, step=12) {
    const start=Math.floor(left/step)*step, end=Math.ceil(right/step)*step;
    c.beginPath(); c.moveTo(start,2);
    for(let x=start;x<=end;x+=step)c.lineTo(x,heightAt(x));
    c.lineTo(end,2); c.closePath(); c.fillStyle=color; c.fill();
  }

  function roof(c, x, y, w, h, shade=ink.roof, cap=ink.snow) {
    polygon(c,shade,[x-3,y,x+h*.74,y-h,x+w-h*.52,y-h,x+w+4,y]);
    polygon(c,ink.roofShade,[x+w-h*.52,y-h,x+w+4,y,x+w-h*.72,y]);
    polygon(c,cap,[x-2,y,x+h*.72,y-h-1.5,x+w-h*.52,y-h-1.5,x+w-h*.4,y-h+1,x+h*.94,y-h+1]);
    box(c,ink.eave,x-2,y,w+4,1.6);
    // A folded seam, sunlit on the left, pitches the whole roof toward the river.
    if(w>147){
      for(let a=x+14;a<x+w-h-3;a+=22)line(c,'#b0b9a84a',.7,a,y-1,a+h*.46,y-h+2);
    }
  }
  function cupola(c, x, y, r, hue, shadow, patterned=false) {
    // A rolling shoulder, a constricted neck and a long finial define the onion silhouette.
    c.save(); c.translate(x,y); c.scale(r,r);
    const body = new Path2D('M-.67 0 C-1.12 -.27 -1.06 -.89 -.63 -1.19 Q-.14 -1.54 0 -1.99 Q.14 -1.58 .64 -1.22 C1.15 -.78 1.03 -.24 .63 0 Z');
    c.fillStyle=hue; c.fill(body); c.save();c.clip(body);
    c.fillStyle=shadow; c.beginPath();c.moveTo(0,-2);c.bezierCurveTo(.15,-1.17,.74,-.56,.39,.07);
    c.lineTo(1.45,.12);c.lineTo(1.45,-1.8);c.fill();
    if(patterned){
      c.strokeStyle='#edd6aa';c.lineWidth=.14;
      for(let k=-3;k<4;k++){
        c.beginPath();c.moveTo(-1.3+k*.53,-1.6);
        c.bezierCurveTo(-1.1+k*.55,-.83,.22+k*.53,-.55,.12+k*.51,.25);c.stroke();
      }
    } else {
      c.strokeStyle='#ffe2a084';c.lineWidth=.075;c.beginPath();c.moveTo(-.02,-1.7);
      c.quadraticCurveTo(-.65,-.8,-.51,-.28);c.stroke();
    }
    c.restore();
    line(c,'#b38c70',.053,0,-2.56,0,-1.85);line(c,'#ba9579',.046,-.14,-2.34,.14,-2.34);
    c.restore();
  }
  function belfry(c,x,y,scale) {
    c.save();c.translate(x,y);c.scale(scale,scale);
    // Ivan the Great: three successively narrower octagonal tiers and a gilded bulb.
    const tiers=[[-24,-68,48,70],[-20,-115,40,48],[-13,-154,26,39]];
    for(const [x0,top,w,h] of tiers) {
      polygon(c,'#d8bab1',[x0,top,x0+5,top-3,x0+w-7,top-3,x0+w,top,x0+w,top+h,x0,top+h]);
      box(c,'#f0d7bd',x0+5,top-1,w*.51,h+1);
      box(c,'#b7a0a8',x0+w*.77,top+1,w*.23,h-1);
      for(let j=0;j<3;j++)arch(c,j===2?'#9e8a91':'#927c83',x0+w*(.19+.29*j),top+h*.71,w*.17,h*.46);
      box(c,'#c2a59d',x0-2,top,w+4,4);box(c,'#f4dabb',x0-3,top-2,w+6,2);
    }
    box(c,'#c6a76f',-14,-158,28,4);
    cupola(c,0,-158,13,'#e0b36f','#bd9468');
    c.restore();
  }
  function arcade(c,x,y,count,step,w,h) {
    for(let i=0;i<count;i++){
      const cx=x+i*step;
      arch(c,'#e8c9ac',cx,y+1,w+3,h+2);
      arch(c,i%7===5?'#c99f76':'#aa9294',cx,y,w,h);
      box(c,'#e2c4a9',cx-.5,y-h*.8,.8,h*.78);
      line(c,'#d9bda6',.75,cx-w*.42,y-h*.57,cx+w*.42,y-h*.57);
    }
  }
  function palace(c,x,y) {
    c.save();c.translate(x,y);
    // Long Kremlin Palace façade, its elevated central pavilion and characteristic green roof.
    polygon(c,ink.stoneShade,[0,0,0,-79,396,-79,423,-71,423,0]);
    box(c,ink.stone,0,-81,396,84);
    box(c,'#e4c3a6',5,-77,388,30);
    roof(c,-3,-81,401,15);
    for(let i=0;i<7;i++){
      const px=20+i*56;box(c,'#d0aba1',px,-74,3,61); box(c,'#eed0af',px-2,-75,2.5,63);
    }
    arcade(c,12,-51,27,14.3,7,16);
    for(let i=0;i<27;i++){
      const cx=12+i*14.3;
      box(c,i%9===1?'#e6c28d':'#ae9495',cx-3,-37,6,13);
      box(c,'#c4a295',cx-5,-39,10,1.4);
    }
    box(c,'#c9a79c',-2,-46,399,3);box(c,'#f0d4b3',-3,-47,402,1.6);
    box(c,'#c7a19b',-3,-16,400,5);
    // Central pavilion is projected in front, not a pitched roof stuck on a box.
    box(c,'#e6c6a7',150,-107,86,109);
    polygon(c,'#c9a7a0',[236,-107,246,-102,246,2,236,2]);
    arcade(c,160,-83,5,15.7,8,14);
    arcade(c,160,-51,5,15.7,8,17);
    roof(c,146,-107,94,17);
    ellipse(c,'#c8a56d',193,-135,9.5,7);
    box(c,ink.roofShade,182,-136,22,13);
    for(const dx of [-7,-2,3,8])box(c,'#c4c3a5',192+dx,-135,2,6);
    c.beginPath();c.moveTo(179,-136);c.bezierCurveTo(182,-137,182,-146,189,-148);
    c.quadraticCurveTo(193,-151,197,-147);c.quadraticCurveTo(202,-144,204,-137);
    c.lineTo(208,-136);c.closePath();c.fillStyle=ink.roof;c.fill();
    line(c,ink.snow,1.1,180,-136,188,-147);
    line(c,'#9c877c',1.1,193,-148,193,-172);
    polygon(c,'#e7cbc0',[194,-171,204,-171,211,-169,205,-167,194,-167]);
    polygon(c,'#ac929c',[194,-168,204,-167,211,-169,205,-165,194,-165]);
    for(const dx of [1,74,134,247,323,390]){
      box(c,'#e6c6ac',dx,-77,3.3,61);
      box(c,'#f1d6b8',dx-2,-77,7,2.2);
    }
    c.restore();
  }
  function fortressTower(c,x,y,factor,clock=false) {
    c.save();c.translate(x,y);c.scale(factor,factor);
    polygon(c,ink.brickShade,[-27,0,-25,-77,-16,-84,21,-84,29,-78,31,0]);
    polygon(c,ink.brick,[-25,-77,-14,-82,14,-82,18,0,-26,0]);
    for(let row=0;row<3;row++) for(let i=0;i<3;i++) {
      const dx=-11+9*i;arch(c,'#976b71',dx,-11-row*18,3.2,7);
    }
    box(c,'#deb39d',-28,-80,57,3);
    box(c,'#ac7874',-20,-112,40,32);
    if(clock){
      ellipse(c,'#ddbd84',1,-97,11,11);ellipse(c,'#52656a',1,-97,9.3,9.3);
      for(let hour=0;hour<12;hour++){
        const a=hour*tau/12, xx=Math.cos(a),yy=Math.sin(a);
        line(c,'#e6c389',.94,1+xx*7.3,-97+yy*7.3,1+xx*8.6,-97+yy*8.6);
      }
      line(c,'#f3d798',1.35,1,-97,1,-104);line(c,'#f3d798',1.35,1,-97,6,-95);
    } else {
      for(const dx of [-11,0,11]) arch(c,'#836975',dx,-87,5,14);
    }
    box(c,ink.stoneLight,-23,-114,46,3.5);
    polygon(c,ink.brickLight,[-17,-114,-16,-132,-10,-138,10,-138,17,-132,18,-114]);
    for (const dx of [-9,0,9]) arch(c,ink.shadow,dx,-117,4.8,12);
    polygon(c,ink.roofShade,[-22,-137,-15,-147,-2.5,-188,0,-195,2.5,-188,16,-147,23,-137]);
    polygon(c,ink.roof,[-21,-138,-14,-147,0,-195,3,-144,0,-137]);
    line(c,'#dbceae',1.15,-14,-147,0,-193);
    line(c,'#bdc3ad',.85,4,-143,0,-192);
    for(const dx of [-14,-5,5,14]){
      polygon(c,'#dbbc9d',[dx-5,-137,dx,-145,dx+5,-137]);
      polygon(c,'#927b7d',[dx-2.8,-137,dx,-141.5,dx+2.8,-137]);
    }
    box(c,ink.snow,-21,-137.6,42,1.6);
    for(const dx of [-22,22]){
      polygon(c,'#dbc0ac',[dx-3,-113,dx-2.4,-126,dx,-132,dx+2.4,-126,dx+3,-113]);
      polygon(c,ink.roofShade,[dx-4,-125,dx,-138,dx+4,-125]);
      line(c,'#e6d2af',.8,dx,-138,dx,-141);
      box(c,ink.stoneLight,dx-3.5,-116,7,2);
    }
    line(c,'#a78e79',1.2,0,-207,0,-190);
    star(c,0,-202,5);
    c.restore();
  }
  function smallChurch(c,x,y,size,tint) {
    c.save();c.translate(x,y);c.scale(size,size);
    box(c,'#d4b6a7',-30,-46,60,49);
    polygon(c,'#bda0a0',[30,-46,42,-39,42,2,30,2]);
    for(const dx of [-19,0,19]){
      ellipse(c,'#efcfb2',dx,-47,10,7);
      arch(c,'#a58c8f',dx,-15,6,16);
    }
    box(c,'#e5c9aa',-11,-66,22,24);cupola(c,0,-66,12,tint,'#b49778');
    c.restore();
  }
  function basil(c,x,y) {
    c.save();c.translate(x,y);
    const tower=(dx,baseY,w,h,color,spiral)=>{
      const r=w*.56;
      polygon(c,'#bd8279',[dx-w*.67,baseY,dx-w*.5,baseY-h,dx+w*.36,baseY-h-2,dx+w*.58,baseY-h,dx+w*.69,baseY]);
      box(c,'#ce9c8a',dx-w*.4,baseY-h,w*.53,h);
      for(let k=0;k<3;k++){
        const ax=dx+(k-1)*w*.3;
        arch(c,'#d6b19b',ax,baseY-h*.39,w*.205,h*.31);
        arch(c,'#906c73',ax,baseY-h*.39,w*.11,h*.25);
      }
      for(let row=0;row<2;row++){
        for(let i=0;i<3;i++){
          const ax=dx+(i-1)*w*.3+row*.3,ay=baseY-h+5+row*5;
          polygon(c,'#d9b398',[ax-w*.15,ay+4,ax,ay-1.5,ax+w*.15,ay+4]);
          polygon(c,'#9f7379',[ax-w*.08,ay+4,ax,ay+1,ax+w*.08,ay+4]);
        }
      }
      box(c,'#e1c7a8',dx-w*.57,baseY-h-2,w*1.14,4);
      cupola(c,dx,baseY-h-3,r,color,color==='#8cabb0'?'#647f8f':'#9b7779',spiral);
    };
    tower(-60,0,23,99,'#b78479',true);
    tower(59,-1,24,101,'#93a7a2',true);
    // Central tent of the Church of the Intercession, framed by smaller domes.
    polygon(c,'#b87875',[-27,2,-20,-92,0,-162,22,-91,30,2]);
    polygon(c,'#d7ad91',[-20,-92,0,-162,2,-91]);
    for(let i=0;i<4;i++){
      const yy=-105-i*12, ww=15-i*2.5;
      line(c,'#e3c4a4',1.7,-ww,yy,ww,yy);
      for(let j=-1;j<=1;j++){
        const xx=j*ww*.57;
        polygon(c,'#ddbb9e',[xx-ww*.23,yy-1,xx,yy-7.5,xx+ww*.23,yy-1]);
        polygon(c,'#9b7279',[xx-ww*.12,yy-1,xx,yy-4.9,xx+ww*.12,yy-1]);
      }
    }
    cupola(c,0,-159,6.5,'#d8ab6f','#b38c71');
    polygon(c,'#bc837c',[-113,1,-109,-30,-72,-40,-37,-33,-11,-48,35,-40,61,-43,113,-31,118,1]);
    tower(-90,0,23,60,'#97aba1',true);
    tower(-38,0,29,81,'#bb837c',true);
    tower(36,0,27,71,'#ba9075',true);
    tower(91,0,23,57,'#8cabb0',true);
    roof(c,-70,-23,136,9,'#839a91');
    for(let i=0;i<8;i++)arch(c,'#8d727b',-57+16*i,-2,8,13);
    c.restore();
  }

  // A continuous Kremlin wall sweeps between the named towers. Its stone line
  // follows the hill instead of ending at the edge of a rectangular illustration.
  function kremlin(c,left,right) {
    const x0=-225,x1=948;
    if (right<x0-30 || left>x1+30) return;
    const center=247;
    if(right>center-225 && left<center+230)palace(c,center-185,ground(center)-30);
    if(right>495 && left<670){
      smallChurch(c,540,ground(540)-30,.71,'#dfb174');
      belfry(c,589,ground(589)-31,.91);
      smallChurch(c,644,ground(644)-32,.8,'#d8b276');
    }
    // Shade and snow on each merlon are a single continuous parapet.
    const top=x=>ground(x)-34-7*Math.sin(x*.0042);
    const l=Math.max(x0,left-17), r=Math.min(x1,right+17);
    if (l<r) {
      c.beginPath(); c.moveTo(l,ground(l)+3);
      for(let x=l;x<=r;x+=9)c.lineTo(x,top(x));
      c.lineTo(r,top(r));c.lineTo(r,ground(r)+6);c.closePath();c.fillStyle=ink.brick;c.fill();
      for(let i=Math.ceil(l/12);i<=Math.floor(r/12);i++){
        const x=i*12, y=top(x);
        polygon(c,ink.brickLight,[x,y+1,x,y-5,x+1,y-6,x+3,y-4,x+5,y-6,x+7,y-5,x+7,y+1]);
        line(c,'#e3c7ad',1,x,y-5.5,x+2,y-5.7);
        line(c,'#c19387',1.2,x,y+3,x+12,top(x+12)+3);
        if(i%2===0)arch(c,'#a57375',x+4,ground(x)-4,12,14);
      }
    }
    const turrets=[[-220,.49],[18,.76],[450,.51],[795,.64],[942,.42]];
    for(const [xx,size] of turrets) if(xx+35>=left&&xx-35<=right)fortressTower(c,xx,ground(xx)+1,size);
  }

  function streetRoof(c,x,y,w,i,style) {
    if(style==='mansard'){
      // A steep, snow-loaded slate roof folds toward the quay. Dormers cut
      // their own silhouettes against the broad cold slope.
      const tall=clamp(w*.22,12,21);
      polygon(c,'#647180',[x-3,y,x+3,y-tall*.61,x+12,y-tall,x+w-11,y-tall,x+w-3,y-tall*.6,x+w+3,y]);
      polygon(c,'#8794a0',[x+3,y-tall*.63,x+12,y-tall,x+w-11,y-tall,x+w-4,y-tall*.63]);
      polygon(c,'#f1dfd2',[x+2,y-tall*.56,x+11,y-tall-1.3,x+w-11,y-tall-1.3,x+w-4,y-tall*.62,
        x+w*.61,y-tall*.67,x+w*.39,y-tall*.52,x+w*.17,y-tall*.61]);
      for(let dx=15;dx<w-8;dx+=21){
        box(c,'#b4a5a3',x+dx-3.2,y-tall*.47,6.4,tall*.43);
        box(c,'#786f7b',x+dx-1.7,y-tall*.44,3.4,tall*.31);
        polygon(c,'#e9d6c9',[x+dx-4.8,y-tall*.43,x+dx,y-tall*.71,x+dx+4.8,y-tall*.43]);
      }
      box(c,ink.eave,x-2,y,w+4,2);
    }else if(style==='factory'){
      const count=Math.max(2,Math.round(w/26)),bay=w/count;
      for(let n=0;n<count;n++){
        const a=x+n*bay;
        polygon(c,'#ac827c',[a,y+2,a,y-2,a+bay*.22,y-2,a+bay*.22,y-5,a+bay*.36,y-5,
          a+bay*.36,y-8,a+bay*.5,y-10,a+bay*.64,y-8,a+bay*.64,y-5,a+bay*.78,y-5,a+bay*.78,y-2,a+bay,y-2,a+bay,y+2]);
        line(c,'#eddbce',1.5,a+bay*.22,y-5.4,a+bay*.36,y-5.4);
        line(c,'#eddbce',1.7,a+bay*.36,y-8.2,a+bay*.5,y-10.2);
        arch(c,'#997980',a+bay*.5,y,3.4,4.5);
      }
    }else{
      roof(c,x-1,y,w+1,7+(i%3)*2, i%3===0?'#9c8586':ink.roof);
    }
  }
  function house(c,x,y,w,h,i,style) {
    const colors=['#c8a59e','#d9bba0','#bc9a9c','#e1c8ac','#ccaaae'];
    const hue=colors[i%colors.length];
    const side=Math.min(13,w*.12);
    const foundation=Math.max(y+2,ground(x)+3,ground(x+w)+3);
    box(c,style==='factory'?'#b78783':hue,x,y-h,w,foundation-y+h);
    polygon(c,style==='factory'?'#9a7782':'#b29699',[x+w-side,y-h,x+w,y-h+4,x+w,foundation,x+w-side,foundation]);
    const cornice=y-h+3;
    streetRoof(c,x,y-h,w,i,style);
    box(c,style==='factory'?'#c89b8f':'#e9cfb6',x-1,cornice,w-side+3,2);
    if(style==='mansion'){
      for(const a of [.22,.32,.66,.76]){
        box(c,'#b4989a',x+w*a+1.5,y-h+4,2.9,h-4);
        box(c,'#e1c6ae',x+w*a,y-h+4,2.8,h-4);
        box(c,'#e9d2b6',x+w*a-.6,y-h+4,4.1,2.3);
      }
      polygon(c,'#d6b5a1',[x+w*.24,y-h,x+w*.48,y-h-12,x+w*.71,y-h]);
      line(c,ink.snow,1.6,x+w*.24,y-h,x+w*.48,y-h-12);
      ellipse(c,'#b29a96',x+w*.48,y-h-4,2.5,1.8);
    }
    if (i%3 && style!=='factory') {
      const chimneyTop=y-h-(style==='mansard'?25:14);
      box(c,'#ab8e91',x+w*.73,chimneyTop,4.6,9);box(c,'#e8d2c4',x+w*.73-1,chimneyTop-1.5,6.5,2);
    }
    const count=Math.max(3,Math.round((w-side)/14));
    for(let row=0;row<(h>48?2:1);row++) {
      const by=y-h+19+row*16;
      for(let col=0;col<count;col++){
        const wx=x+9+col*(w-side-15)/count;
        const lit=(i+col+row*4)%11===0;
        if(style==='factory'){
          arch(c,'#ceaa95',wx+2.2,by+1,8,12);
          arch(c,lit?'#eac997':'#826f7d',wx+2.2,by+1,5.9,9.7);
          line(c,'#bd9e95',.8,wx+2.2,by-7,wx+2.2,by);
        }else{
          box(c,lit?'#f2cc88':'#99848d',wx,by-7,4.5,8);
          box(c,'#ddc2aa',wx-1,by+1,6.5,1);
        }
      }
    }
    if(w>90)arch(c,'#957e87',x+w*.55,y,9,15);
  }
  const blocks=[
    [1020,1310], [1420,1660], [2390,2760], [2810,3120], [3890,4440],
    [4600,4970],[5080,5490],[5690,5820],[6280,6700],[6910,7470],[7640,7880]
  ];
  function streets(c,left,right) {
    blocks.forEach(([start,end],streetIndex)=>{
      if (start>right+22||end<left-22)return;
      let x=start, i=streetIndex*19;
      while(x<end-25){
        const w=Math.min(end-x,42+random(i+25)*77);
        const height=30+random(i+7)*36+((streetIndex===6)?12:0);
        const style=streetIndex===6||streetIndex===9?'factory':
          (i%5===1||((streetIndex===1||streetIndex===8)&&i%2))?'mansard':
          w>70&&i%3===1?'mansion':'street';
        if(x+w+12>=left&&x-12<=right)house(c,x,ground(x+w*.45)+3,w,height,i,style);
        x+=w+2+random(i+38)*6;i++;
      }
    });
    if(right>3120 && left<3890) {
      // From the south embankment the clock gate stands to the west (left)
      // of Saint Basil's clustered domes. The brick curtain meets its base.
      const gate=3400, church=3650;
      const l=Math.max(3150,left-10),r=Math.min(gate+8,right+10);
      if(l<r){
        const top=x=>ground(x)-12-18*ease((x-3150)/210);
        c.beginPath();c.moveTo(l,ground(l)+1);
        for(let x=l;x<=r;x+=8)c.lineTo(x,top(x));
        c.lineTo(r,top(r));c.lineTo(r,ground(r)+4);c.closePath();c.fillStyle='#b4817c';c.fill();
        for(let x=Math.ceil(l/13)*13;x<r;x+=13){
          const y=top(x);
          polygon(c,'#b7837a',[x,y+.9,x,y-4,x+2,y-5,x+3.5,y-3.2,x+5.5,y-5,x+7,y-4,x+7,y+.9]);
          line(c,'#ddbeaa',.85,x,y-4,x+1.9,y-4.8);
        }
      }
      if(left<gate+42&&right>gate-42)fortressTower(c,gate,ground(gate)+1,.97,true);
      if(left<church+122&&right>church-118)basil(c,church,ground(church)-2);
    }
  }

  function tree(c,x,y,h,seed,warm=false) {
    // Tapered forked branches belong to a trunk planted into the sloping terrace.
    c.save(); c.translate(x,y); c.scale(h/70,h/70);
    const bark=warm?'#92777d':'#97828a';
    const lean=(random(seed)-.5)*10;
    polygon(c,bark,[-2,2,2.2,2,lean+1,-50,lean*.9,-63,lean-1.4,-49]);
    polygon(c,'#e7d1bd',[-2,0,-.9,-1,lean-.6,-50,lean-.3,-58,lean-1.4,-48]);
    c.lineCap='round';
    for(let j=0;j<7;j++){
      const direction=j%2===0?-1:1;
      const n=seed+j*17;
      const sy=-23-j*4.7;
      const rx=lean*(-sy/60);
      const bendX=rx+direction*(6+random(n+2)*5),bendY=sy-5-random(n+3)*5;
      const tipX=bendX+direction*(4+random(n+4)*12),tipY=bendY-9-random(n+7)*14;
      polygon(c,bark,[rx-.7,sy+1,rx+1,sy-2,bendX,bendY-1,tipX,tipY,bendX+.5,bendY+1]);
      line(c,'#ac949a',.77,(tipX+bendX)/2,(tipY+bendY)/2,tipX-direction*5,tipY-9);
      line(c,'#b0969a',.65,tipX,tipY,tipX+direction*(2+random(n+5)*5),tipY-5);
    }
    c.restore();
  }
  function garden(c,left,right) {
    // An irregular line of bare crowns on the park terrace. Snow catches
    // upper boughs but falls through the interior gaps; the hill covers roots.
    for(let i=Math.floor((left-92)/37);i<=Math.ceil((right+92)/37);i++){
      const x=i*37+random(i+37)*19, u=mod(x,span);
      const grove=band(u,420,770,80)+band(u,1220,1690,80)+band(u,2860,3410,140)+
        band(u,3730,4030,80)+band(u,5520,6300,130)+band(u,7350,7830,90);
      if(grove<.14||random(i+161)>.34+grove*.47)continue;
      const y=ground(x)+3, h=11+grove*(12+random(i+26)*18),rad=h*.28;
      const base=y-h*.57;
      polygon(c,'#ad909b',[x-2,y,x+.5,y,x+1,base+3,x-1,base+1]);
      for(let j=0;j<5;j++){
        const sx=x+(j-2)*rad*.68, sy=base+Math.abs(j-2)*rad*.28-random(i*11+j)*rad*.63;
        line(c,'#ad909b',1.05,x,y-4,sx,sy);
        c.beginPath();c.moveTo(sx-rad,sy+3);
        c.bezierCurveTo(sx-rad*1.15,sy-rad*.38,sx-rad*.7,sy-rad,sx-rad*.36,sy-rad*.82);
        c.bezierCurveTo(sx-rad*.18,sy-rad*1.26,sx+rad*.61,sy-rad*.8,sx+rad*.54,sy-rad*.53);
        c.bezierCurveTo(sx+rad*1.27,sy-rad*.12,sx+rad,sy+rad*.45,sx+rad*.54,sy+rad*.56);
        c.quadraticCurveTo(sx-rad*.5,sy+rad*.9,sx-rad,sy+3);
        c.fillStyle=['#bba5ab','#b9a4aa','#b6a2a8'][(j+i%3+3)%3];c.fill();
        c.beginPath();c.moveTo(sx-rad*.8,sy-rad*.38);
        c.quadraticCurveTo(sx-rad*.5,sy-rad*.87,sx-rad*.27,sy-rad*.67);
        c.quadraticCurveTo(sx-rad*.08,sy-rad*.99,sx+rad*.27,sy-rad*.78);
        c.strokeStyle='#d9c6c1';c.lineWidth=1.3;c.stroke();
      }
    }
  }

  function quay(c,left,right) {
    const start=Math.floor(left/8)*8-8,end=Math.ceil(right/8)*8+8;
    // Windows/trees sit higher than the approach road. Under the bridge only
    // the distant bank, its river and the scalloped underside of the deck show.
    if(right>bridge.left-12 && left<bridge.right+12) {
      // Beyond the real opening the quieter channel recedes to a continuous
      // strip of the opposite shore, so remote roof shapes stay on land.
      const bx=bridge.left,bw=bridge.right-bx;
      box(c,'#c2afba',bx,-60,bw,18);
      c.beginPath();c.moveTo(bx,-59);
      for(let x=bx;x<=bridge.right+10;x+=10)c.lineTo(x,-58.5+Math.sin(x*.01)*1.1);
      c.strokeStyle='#e0ced0';c.lineWidth=1.6;c.stroke();
      const grad=c.createLinearGradient(0,-54,0,0);
      grad.addColorStop(0,'#c4b1ba');grad.addColorStop(1,'#a9acb7');
      box(c,grad,bx,-55,bw,57);
      for(let i=0;i<24;i++){
        const xx=bridge.left+random(i+64)*(bridge.right-bridge.left);
        const yy=-39+random(i+81)*38;
        line(c,'#e0ccd05e',1.1,xx,yy,xx+6+random(i+28)*21,yy);
      }
    }
    // Build the complete profile as ONE path. Five arch openings are cut from
    // that mass; adjoining abutments and streets consequently share both edges.
    c.beginPath();c.moveTo(start,2);
    for(let x=start;x<=end;x+=8)c.lineTo(x,quayTop(x));
    c.lineTo(end,2);c.closePath();
    const piers=[bridge.left,1832,1951,2072,2193,bridge.right];
    for(let i=0;i<piers.length-1;i++){
      const a=piers[i]+7,b=piers[i+1]-7;
      const crown=quayTop((a+b)/2)+10;
      c.moveTo(a,3);c.lineTo(a,-5);
      c.bezierCurveTo(a+1,crown+7,a+(b-a)*.27,crown,(a+b)/2,crown);
      c.bezierCurveTo(b-(b-a)*.27,crown,b-1,crown+7,b,-5);
      c.lineTo(b,3);c.closePath();
    }
    const masonry=c.createLinearGradient(0,-64,0,2);
    masonry.addColorStop(0,'#bca5a0');masonry.addColorStop(1,'#978a99');
    c.fillStyle=masonry;c.fill('evenodd');
    // Curved arch rims and softly shaded cutwaters sit on the same geometry.
    if(right>=bridge.left-15&&left<=bridge.right+15){
      for(let i=0;i<piers.length-1;i++){
        const a=piers[i]+7,b=piers[i+1]-7,crown=quayTop((a+b)/2)+10;
        c.beginPath();c.moveTo(a,-4);
        c.bezierCurveTo(a+1,crown+7,a+(b-a)*.27,crown,(a+b)/2,crown);
        c.bezierCurveTo(b-(b-a)*.27,crown,b-1,crown+7,b,-4);
        c.strokeStyle='#e0c4ad';c.lineWidth=3;c.stroke();
        box(c,'#ddbeaa',(a+b)/2-2.8,crown-5,5.6,7);
        for(const t of [.18,.31,.69,.82]){
          const dx=2*t-1, yy=crown+(1-Math.sqrt(1-dx*dx))*(-5-crown);
          line(c,'#c9aca8',.85,a+(b-a)*t,yy-3,a+(b-a)*t+dx*1.7,yy-5.6);
        }
      }
      for(const pier of piers){
        polygon(c,'#b79d9d',[pier-6.3,0,pier-5.4,-17,pier,-20,pier+6,-17,pier+7,0]);
        polygon(c,'#cbb0aa',[pier-6.3,0,pier-5.4,-17,pier,-20,pier,0]);
      }
    }
    for(let x=Math.floor(start/32)*32;x<end;x+=32) {
      if(x<bridge.left-8||x>bridge.right+8){
        const y=quayTop(x);
        line(c,'#9d899158',.8,x,y+4,x+1,Math.min(.1,y+11)); 
        if(Math.floor(x/32)%3===0)line(c,'#e4cbb744',.9,x+3,y+9,x+21,y+9);
      }
    }
    c.beginPath();c.moveTo(start,quayTop(start)-.8);
    for(let x=start+8;x<=end;x+=8)c.lineTo(x,quayTop(x)-.8);
    c.strokeStyle='#e9d9cc';c.lineWidth=3.2;c.stroke();
    // A low iron parapet continues up the ramp and over every opening.
    c.beginPath();c.moveTo(start,quayTop(start)-5.3);
    for(let x=start+8;x<=end;x+=8)c.lineTo(x,quayTop(x)-5.3);
    c.strokeStyle='#8c7d875e';c.lineWidth=1;c.stroke();
    for(let x=Math.ceil(start/19)*19;x<end;x+=19)line(c,'#8e7e887c',.9,x,quayTop(x)-.5,x,quayTop(x)-5.5);
    for(let x=Math.floor(start/141)*141;x<end;x+=141) {
      if(x<bridge.left && x>bridge.left-80)continue;
      const y=quayTop(x)-2;
      const selected=mod(Math.floor(x/141),3)===1;
      if(selected){
        const lamp=c.createRadialGradient(x,y-22.4,1,x,y-22.4,7);
        lamp.addColorStop(0,'#ffde9a75');lamp.addColorStop(1,'#ffdb9a00');
        box(c,lamp,x-7,y-30,14,14);
        ellipse(c,'#efc99269',x+1,y+1,8.8,1.1);
      }
      line(c,'#84727a',1.15,x,y,x,y-20);
      polygon(c,'#897881',[x-2.3,y-24,x,y-26.6,x+2.3,y-24,x+1.2,y-20,x-1.2,y-20]);
      box(c,'#f8d99e',x-1,y-23.8,2,2.8);
    }
  }

  function mainArtwork(c,left,right) {
    // Draw a hillside behind the quay but leave the canal mouth empty.
    const terrace = (start,end)=>{
      if(start>=end)return;
      const step=8;
      c.beginPath();c.moveTo(start,1);c.lineTo(start,ground(start));
      for(let x=Math.ceil(start/step)*step;x<end;x+=step)c.lineTo(x,ground(x));
      c.lineTo(end,ground(end));c.lineTo(end,1);c.closePath();c.fillStyle='#c8b4b4';c.fill();
      c.beginPath();c.moveTo(start,ground(start)-.6);
      for(let x=Math.ceil(start/step)*step;x<end;x+=step)c.lineTo(x,ground(x)-.6);
      c.lineTo(end,ground(end)-.6);c.strokeStyle='#e5d2c5';c.lineWidth=3.3;c.stroke();
      // Snow drifts along the public garden lip echo the snow on the mansards.
      const driftStep=span/88;
      for(let i=Math.floor((start-75)/driftStep);i<=Math.ceil(end/driftStep);i++){
        const seed=mod(i,88);
        const xx=i*driftStep+random(seed+12)*14,y=ground(xx),ww=16+random(seed+93)*36;
        if(xx>bridge.left-65&&xx<bridge.right+30)continue;
        const dy=ground(xx+ww)-y;
        c.beginPath();c.moveTo(xx,y);
        c.bezierCurveTo(xx+ww*.18,y+dy*.18-.8,xx+ww*.24,y+dy*.24-3.3,xx+ww*.49,y+dy*.49-2.9);
        c.quadraticCurveTo(xx+ww*.79,y+dy*.79-3.2,xx+ww,y+dy+1);
        c.quadraticCurveTo(xx+ww*.45,y+dy*.45+1.8,xx,y);
        c.fillStyle='#e8d7cc';c.fill();
      }
    };
    garden(c,left,right);
    streets(c,left,right);kremlin(c,left,right);
    terrace(left,Math.min(right,bridge.left));terrace(Math.max(bridge.right,left),right);
    const spacing=span/292;
    const first=Math.floor((left-60)/spacing),last=Math.ceil((right+60)/spacing);
    for(let i=first;i<=last;i++){
      const seed=mod(i,292),x=i*spacing+random(seed+14)*12;
      if(x>bridge.left-9&&x<bridge.right+9)continue;
      const grove = band(mod(x,span),1160,1680,110) + band(mod(x,span),5800,6260,110);
      if(random(seed+19)>.43+grove*.43)continue;
      const thick=27+random(seed+211)*23+grove*12;
      tree(c,x,quayTop(x)-4-random(seed+67)*5,thick,seed,seed%4===0);
    }
    quay(c,left,right);
  }
  function distantArtwork(c,left,right) {
    const top=x=>-44-8*Math.cos(x*tau/2048)-4*Math.sin(x*tau/512);
    for(let i=Math.floor((left-150)/64);i<Math.ceil((right+150)/64);i++){
      const j=mod(i,128), x=i*64, w=36+random(j+116)*42;
      const y=top(x), h=11+random(j+41)*31;
      const hue=j%3===0?'#b2a0ae':'#bdabba';
      const roofHeight=2+5*random(j+31);
      polygon(c,hue,[x,y+1,x,y-h,x+3,y-h,x+7,y-h-roofHeight,x+w-9,y-h-roofHeight,x+w-3,y-h,x+w,y-h,x+w,y+1]);
      if(j%6===3)box(c,'#b0a1af',x+w*.7,y-h-10,3,8);
      if(j%5===1)line(c,'#d1bec0',.8,x+8,y-h-roofHeight,x+w-9,y-h-roofHeight);
      if(j===3 || j===47 || j===93){
        const sp=x+w*.4;
        polygon(c,'#b5a5b2',[sp-48,y+3,sp-48,y-26,sp-37,y-26,sp-37,y-35,sp-26,y-35,sp-26,y-51,sp-19,y-51,
          sp-19,y-65,sp-12,y-66,sp-11,y-76,sp-5,y-76,sp-4,y-85,sp-1.5,y-85,sp,y-103,sp+1.5,y-85,sp+4,y-85,
          sp+5,y-76,sp+11,y-76,sp+12,y-66,sp+19,y-65,sp+19,y-51,sp+26,y-51,sp+26,y-35,sp+37,y-35,sp+37,y-26,sp+48,y-26,sp+48,y+3]);
        for(const dx of [-11,-6,5,10])box(c,'#aa9eac',sp+dx,y-55,1.5,29);
        for(const dx of [-32,32])polygon(c,'#b5a5b2',[sp+dx-2,y-35,sp+dx,y-44,sp+dx+2,y-35]);
      }
    }
    ridge(c,left,right,top,'#b5a7b1');
  }
  // Build a tile with its neighbours' overhanging geometry and expose the
  // central part. Re-reading the same world coords on each side avoids seams.
  const caches = {near:new Map(), far:new Map()};
  function tile(kind,index) {
    const i=mod(index,span/tileSize);
    const cache=caches[kind];
    if(cache.has(i))return cache.get(i);
    const output=document.createElement('canvas');
    output.width=tileSize+pad*2;output.height=artworkHeight;
    const c=output.getContext('2d');
    c.translate(pad-i*tileSize,artworkHeight);
    const x0=i*tileSize-pad, x1=(i+1)*tileSize+pad;
    if(kind==='near'){
      // The Kremlin's western end straddles the world wrap.
      for(let lap=-1;lap<=1;lap++) {
        const shift=lap*span;
        const a=Math.max(-256,x0-shift),b=Math.min(span-256,x1-shift);
        if(b<=a)continue;
        c.save();c.translate(shift,0);c.beginPath();c.rect(a,-artworkHeight,b-a,artworkHeight+2);c.clip();
        mainArtwork(c,a,b);c.restore();
      }
    } else distantArtwork(c,x0,x1);
    if(cache.size>=8)cache.delete(cache.keys().next().value);
    cache.set(i,output);
    return output;
  }
  function plane(c,kind,offset,scale,width,height) {
    const first=Math.floor(offset/tileSize), end=offset+width/scale;
    c.save();c.translate(0,height);c.scale(scale,scale);
    c.translate(-offset,-artworkHeight);
    for(let i=first;i*tileSize<end;i++){
      const sheet=tile(kind,i);
      c.drawImage(sheet,pad,0,tileSize,artworkHeight,i*tileSize,0,tileSize+.12,artworkHeight);
    }
    c.restore();
  }
  function paint(c,s,width,height) {
    c.clearRect(0,0,width,height);
    const scale=clamp(width/1040,.60,1);
    const camera=s.travel*.39;
    const framing=width<600 ? width*.10 : width*.45;
    plane(c,'far',s.travel*.145/scale+180,scale,width,height);
    plane(c,'near',(camera-framing)/scale,scale,width,height);
  }
  return {paint};
})();
