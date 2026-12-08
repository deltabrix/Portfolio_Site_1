/* Individually painted seabed elevations and the organisms rooted in them. */
const JourneyOcean = (() => {
  'use strict';
  const base = 'art/play/ocean-v21/';
  const reefPace = 1.35;
  const images = {}, deepInks = {};
  let ground = {};
  const repeat = (x, period) => ((x % period) + period) % period;
  const clamp = (x, low, high) => Math.max(low, Math.min(high, x));
  function smooth(low, high, x) {
    const t = clamp((x-low)/(high-low),0,1);
    return t*t*(3-2*t);
  }
  const strata = {
    distance: {rate:.105, depth:710, offset:11, phase:132, scale:.49},
    shallow: {rate:.27, depth:710, offset:126, phase:421, scale:.47},
    deep: {rate:.404, depth:1450, offset:21, phase:1170, scale:.47}
  };
  const shapes = {
    'coral-branch':[.35,.968], 'coral-brain':[.50,.94], 'coral-fan':[.42,.972],
    'grass':[.17,.948], 'near-rock':[.51,.945]
  };
  function loadImage(key, suffix = '') {
    return new Promise(resolve => {
      const image = new Image();
      image.decoding = 'async';
      image.fetchPriority = key==='shallow' || key==='distance' ? 'high' : 'auto';
      image.onload = () => resolve(image);
      image.onerror = () => resolve(null);
      image.src = base+key+suffix+'.webp';
    });
  }

  async function loadProp(key) {
    const image = await loadImage(key);
    if (!image) return;
    images[key] = image;
    if (!shapes[key]) return;
    const tint = document.createElement('canvas');
    tint.width = image.width;
    tint.height = image.height;
    const ink = tint.getContext('2d');
    ink.drawImage(image,0,0);
    ink.globalCompositeOperation = 'source-atop';
    ink.fillStyle = 'rgba(18,79,109,.61)';
    ink.fillRect(0,0,tint.width,tint.height);
    deepInks[key] = tint;
  }

  const propsReady = Promise.all([
    fetch(base+'ground-long.json').then(r=>r.json()).then(data=>{ground=data;}).catch(()=>{}),
    ...['distance',...Object.keys(shapes)].map(loadProp)
  ]);
  const terrain = ['shallow','deep-west','deep-east'];
  let terrainReady, terrainSuffix;

  function density(s) {
    return s.rasterScale ?? (s.scale || 1) * Math.min(window.devicePixelRatio || 1, 1.75);
  }

  function resize(s) {
    // At this density even the smaller painting has at least one source texel
    // per backing pixel. Keep the old set visible until all replacements load.
    const suffix = density(s)*strata.deep.scale <= .5 ? '-half' : '';
    if (suffix === terrainSuffix) return;
    terrainSuffix = suffix;
    const pending = Promise.all(terrain.map(async key => {
      return await loadImage(key,suffix) || (suffix ? loadImage(key) : null);
    })).then(paintings => {
      if (terrainReady !== pending) return;
      terrain.forEach((key,i) => {
        if (paintings[i]) images[key] = paintings[i];
      });
    });
    terrainReady = pending;
  }

  function plane(s,surface,key) {
    const config=strata[key], image=images[key], datum=ground[key];
    if (!datum || (datum.pages ? !datum.pages.some(page=>images[page.key]) : !image)) return null;
    // Preserve the painting's isotropic native resolution, even on a large
    // high-density screen. Camera motion is separately projected onto this plane.
    const scale=Math.min(config.scale,1/density(s));
    const width=datum.w*scale, height=datum.h*scale;
    const scrollRate = config.rate * (key === 'distance' ? 1.15 : reefPace);
    const origin=s.width*.34-s.travel*scrollRate-config.phase;
    const left=-repeat(-origin,width);
    const y=JourneyEnvironment.waterPlaneY(s,surface,config.depth,config.rate)+config.offset+(datum.nativeTop || 0)*scale;
    const profile=datum.profile, count=profile.length;
    function floorAt(screenX) {
      const u=repeat(screenX-origin,width)*count/width;
      const i=Math.floor(u), f=u-i;
      return y+(profile[i]*(1-f)+profile[(i+1)%count]*f)*scale;
    }
    function contactAt(screenX,inset) {
      let root=(floorAt(screenX)-y+inset)/scale;
      if(datum.supports) {
        const ix=Math.floor(repeat(screenX-origin,width)/scale);
        // Keep the root and its immediate footprint on real painted rock,
        // including a lower ledge whenever the shelf is open under its lip.
        for(let k=-1;k<=1;k++) {
          const runs=datum.supports[repeat(ix+k,datum.w)];
          if(!runs)continue;
          root=Math.max(root,runs[0]+1);
          for(let i=1;i<runs.length;i+=2){
            if(root>=runs[i]-1 && root<runs[i+1]+1)root=runs[i+1]+2;
          }
        }
      }
      return y+root*scale;
    }
    return {key,image,datum,scale,width,height,origin,left,y,floorAt,contactAt};
  }
  function siltWash(c,s,p,top) {
    const shallow=p.key==='shallow', pixel=1/density(s);
    // The native painting has already resolved into this exact pigment. At
    // extreme viewport sizes it continues into quiet, fine offshore sediment.
    const wash=c.createLinearGradient(0,top,0,top+850*pixel);
    wash.addColorStop(0,shallow?'#93a498':'#305565');
    wash.addColorStop(1,shallow?'#82978b':'#274c5d');
    c.fillStyle=wash;c.fillRect(0,top-.1,s.width,s.height-top+.2);
    // Sparse grains are keyed to integer world cells. They are independent
    // native-sized flecks, so there is no repeated row or textured rectangle.
    const step=17*pixel;
    const col=Math.floor(-p.origin/step), end=Math.ceil((s.width-p.origin)/step);
    const first=Math.max(0,Math.floor(-top/step));
    const last=Math.ceil((s.height-top)/step);
    c.beginPath();
    for(let row=first;row<last;row++){
      for(let n=col;n<end;n++){
        let hash=Math.imul(n+1,0x45d9f3b)^Math.imul(row+3,0x5bd1e995);
        hash=Math.imul(hash^(hash>>>16),0x27d4eb2d)>>>0;
        const x=p.origin+(n+((hash>>>10)&1023)/1024)*step;
        const y=top+(row+(hash&1023)/1024)*step;
        const radius=(.45+.42*((hash>>>20)&255)/255)*pixel;
        c.rect(x,y,radius*1.45,radius);
      }
    }
    c.fillStyle=shallow?'rgba(219,224,196,.09)':'rgba(158,188,191,.09)';c.fill();
  }
  function paintPlane(c,s,p) {
    if (!p || p.y>=s.height || (p.key==='distance' && p.y+p.height<0)) return;
    if(p.key!=='distance' && p.y+p.height<s.height)siltWash(c,s,p,p.y+p.height);
    if(!p.datum.pages) {
      for(let x=p.left;x<s.width;x+=p.width)c.drawImage(p.image,x,p.y,p.width+.28,p.height);
      return;
    }
    // Snap the shared boundary to a backing-pixel edge. The correspondingly
    // shifted source rectangle samples the adjacent real painting in its
    // gutters. Both limbs retain the exact same fractional camera translation.
    const transform=c.getTransform();
    const snap=x=>(Math.round(x*transform.a+transform.e)-transform.e)/transform.a;
    for(let x=p.left;x<s.width;x+=p.width) {
      for(const page of p.datum.pages){
        const im=images[page.key], start=x+page.x*p.scale;
        if(!im || start>s.width || start+page.w*p.scale<0)continue;
        const left=snap(start),right=snap(start+page.w*p.scale);
        const sourceScale=im.width/(page.w+2*p.datum.gutter);
        const sourceX=(p.datum.gutter+(left-start)/p.scale)*sourceScale;
        c.drawImage(im,sourceX,0,(right-left)/p.scale*sourceScale,im.height,
          left,p.y,right-left,p.height);
      }
    }
  }

  // Habitat families spread along a route independent of the terrain loop. A
  // station stores a fixed attachment in world coordinates, not a screen mark.
  const habitats = [
    [['coral-branch',0,61,15],['grass',39,34,18],['coral-brain',65,37,32]],
    [['grass',0,41,17],['coral-fan',43,73,23],['grass',72,25,32]],
    [['coral-brain',0,58,17],['coral-brain',36,30,26],['grass',-26,29,20]],
    [['coral-fan',0,57,19],['grass',-28,30,28]],
    [['grass',0,34,16],['grass',24,22,28]],
    [['coral-branch',0,71,19],['coral-branch',41,38,23],['coral-brain',72,30,33]],
    [['coral-brain',0,36,12],['grass',31,30,25]],
    [['coral-fan',0,82,16],['coral-brain',-42,43,22],['grass',43,30,31]]
  ];
  const warmRoute = [
    [96,4,.92],[245,4,.85],[408,0,1.04],[566,1,.78],[679,2,.90],[885,5,.89],[1201,4,.74],
    [1468,7,.94],[1655,2,.85],[1794,4,.72],[2140,6,.96],[2392,3,1.05],
    [2508,0,.83],[2810,4,.75],[3190,5,.96],[3314,2,.76],[3461,7,.85],
    [3715,4,.9],[4061,1,.97],[4217,6,.81],[4489,0,.85],[4752,4,.79],
    [5128,2,.97],[5309,3,.90],[5506,5,.76],[5883,6,.87],[6054,4,.91],
    [6314,7,.88],[6473,0,.96],[6740,2,.84],[7053,4,.81]
  ];
  const deepRoute = [[194,3,.64],[589,6,.70],[1050,4,.69],[1591,3,.88],
    [1957,6,.74],[2400,4,.63],[2812,3,.73],[3269,6,.76],[3974,4,.63],
    [4533,3,.79],[5090,6,.64],[5843,4,.68],[6452,3,.80],[6968,6,.69]];
  const course=7320;
  const contact=document.createElement('canvas');contact.width=100;contact.height=28;
  const sc=contact.getContext('2d');sc.scale(1,.27);const grad=sc.createRadialGradient(50,51,1,50,51,49);
  grad.addColorStop(0,'rgba(22,54,54,.39)');grad.addColorStop(.48,'rgba(32,59,60,.19)');
  grad.addColorStop(1,'rgba(33,71,72,0)');sc.fillStyle=grad;sc.fillRect(0,0,100,104);

  function organism(c,s,kind,x,y,w,turn,mirror,cold,slope) {
    const image=cold ? deepInks[kind] : images[kind];
    if(!image)return;
    w=Math.min(w,image.width/density(s));
    const h=w*image.height/image.width;
    if(x+w<0 || x-w>s.width || y+8<0 || y-h-8>s.height)return;
    const [rx,ry]=shapes[kind];
    const shadow=kind==='grass' ? .29 : kind==='coral-fan' ? .35 : .78;
    c.save();c.translate(x,y);c.rotate(clamp(slope,-.18,.18)*.70);
    c.drawImage(contact,-w*shadow*.43,-2.9,w*shadow,Math.max(4,w*shadow*.16));
    if(mirror)c.scale(-1,1);
    const current=kind==='grass' ? .046 : kind==='coral-fan' ? .012 : 0;
    c.rotate(turn+current*Math.sin(s.time*(kind==='grass'?.88:.57)+w*.92));
    c.drawImage(image,-rx*w,-ry*h,w,h);c.restore();
  }
  function communities(c,s,p,cold) {
    if(!p)return;
    const stations=cold ? deepRoute : warmRoute;
    const min=Math.floor((-p.origin-150)/course), max=Math.floor((s.width-p.origin+150)/course);
    for(let loop=min;loop<=max;loop++) {
      for(let n=0;n<stations.length;n++) {
        const [at,id,amount]=stations[n];
        const x=p.origin+loop*course+at;
        if(x< -150 || x>s.width+150)continue;
        const family=habitats[id], sign=(n+loop)%3===1 ? -1 : 1;
        for(let k=0;k<family.length;k++) {
          const [species,dx,size,inset]=family[k];
          const px=x+dx*amount*sign;
          const y=p.contactAt(px,inset*amount);
          const grade=Math.atan2(p.floorAt(px+12)-p.floorAt(px-12),24);
          const key=(n+1)*11.3+k*37.6+loop*19;
          organism(c,s,species,px,y,size*amount,Math.sin(key)*.045,Math.sin(key*.86)>0,cold,grade);
        }
      }
    }
  }
  function bottom(c,s,surface,p,cold) {
    paintPlane(c,s,p);
    if(!cold && p && typeof JourneySeabedLight!=='undefined') {
      JourneySeabedLight.draw(c,s,surface,{left:p.origin,width:p.width,y:p.y,
        groundAt:x=>p.floorAt(x)+14,opacity:.76});
    }
    communities(c,s,p,cold);
  }

  const middleLight = document.createElement('canvas');
  const lightContext = middleLight.getContext('2d');

  function middleGround(c,s,surface,p) {
    if (!p) return;
    const shade = .68 * smooth(710,1370,s.height*.5-surface);
    if (shade < .004) {
      bottom(c,s,surface,p,false);
      return;
    }

    // Tint just the visible reef pixels. Source-atop keeps their silhouette
    // and coverage intact, including the separate plants on its ledges.
    const scale = c.getTransform().a;
    // Include the tallest coral even if it extends above the painted sand.
    const top = Math.max(0,Math.floor((p.y-96)*scale));
    const width = c.canvas.width, height = c.canvas.height-top;
    if (height <= 0) return;
    if (middleLight.width !== width || middleLight.height !== c.canvas.height) {
      middleLight.width = width;
      middleLight.height = c.canvas.height;
    }
    lightContext.resetTransform();
    lightContext.clearRect(0,0,width,height);
    lightContext.setTransform(scale,0,0,scale,0,-top);
    bottom(lightContext,s,surface,p,false);

    lightContext.save();
    lightContext.resetTransform();
    lightContext.globalCompositeOperation = 'source-atop';
    lightContext.fillStyle = 'rgba(24,91,143,'+shade+')';
    lightContext.fillRect(0,0,width,height);
    lightContext.restore();
    c.drawImage(middleLight,0,0,width,height,0,top/scale,width/scale,height/scale);
  }

  function bearing(p,x,y) {
    if(!p)return 0;
    const ground=p.floorAt(x), solid=p.contactAt(x,y-ground);
    if(solid>y+.08)return 0;
    return smooth(0,7,y-p.contactAt(x,1));
  }
  function proximity(c,s,surface,cold,amount) {
    if(amount<=.003)return;
    const rate=.51,depth=cold?1450:710;
    const origin=s.width*.34-s.travel*rate*reefPace-(cold?1716:386);
    const y=JourneyEnvironment.waterPlaneY(s,surface,depth,rate)+(cold?322:337);
    if(y-130>s.height)return;
    const upper=plane(s,surface,'shallow'), lower=plane(s,surface,'deep');
    const placements=cold ? [250,611,1240,1683,2544,2853] : [116,495,1008,1583,2281,2684];
    const period=3127;
    const min=Math.floor((-origin-150)/period),max=Math.floor((s.width-origin+170)/period);
    c.save();c.globalAlpha*=amount;
    for(let loop=min;loop<=max;loop++){
      for(let i=0;i<placements.length;i++){
        const x=origin+loop*period+placements[i];if(x< -160 || x>s.width+160)continue;
        const seed=placements[i];const foot=y+Math.sin(seed)*24;
        const w=(cold?92:79)+Math.sin(seed*.51)*26;
        const flip=(i%3)===0;
        if(i%3!==1)organism(c,s,'near-rock',x,foot,w,Math.sin(seed)*.04,flip,cold,0);
        const kind=cold ? (i%3===0?'coral-fan':'grass') : (i%3===0?'coral-branch':i%3===1?'grass':'coral-fan');
        // Grass which has no separate near rock must read as growing out of
        // visible substrate, including where the deeper shelf has an open gap.
        const contact=i%3===1 ? smooth(.28,.58,Math.max(bearing(upper,x,foot),bearing(lower,x,foot))) : 1;
        if(contact>0){
          c.save();c.globalAlpha*=contact;
          organism(c,s,kind,x+(i%3===1?0:(flip?-14:14)),foot-(i%3===1?0:w*.11),
            (kind==='grass'?45:54)+Math.cos(seed*.11)*14,0,flip,cold,0);
          c.restore();
        }
      }
    }
    c.restore();
  }
  function water(c,s,surface) {
    const gradient=c.createLinearGradient(0,surface-12,0,surface+2070);
    const colors=[[0,'#82c9cd'],[.05,'#43bec9'],[.16,'#1cabc3'],[.31,'#118fb8'],
      [.43,'#117faf'],[.56,'#126ca5'],[.70,'#115a99'],[.86,'#104985'],[1,'#123d71']];
    for(const [stop,color] of colors)gradient.addColorStop(stop,color);
    c.fillStyle=gradient;c.fillRect(0,Math.max(0,surface-14),s.width,s.height+15);
  }
  function seabed(c,s,surface) {
    water(c,s,surface);JourneyEnvironment.waterLight(c,s,surface);
    c.save();
    c.globalAlpha *= .68;
    paintPlane(c,s,plane(s,surface,'distance'));
    c.restore();
    JourneyWildlife.draw(c,s,surface);JourneyPelagic.draw(c,s,surface);
    JourneyPelagic.drawShoals(c,s,surface,'back');
    // Both reefs remain solid. Parallax raises the nearer shelf in front
    // of the middle ground as the camera follows the dive.
    middleGround(c,s,surface,plane(s,surface,'shallow'));
    bottom(c,s,surface,plane(s,surface,'deep'),true);
    JourneyPelagic.drawShoals(c,s,surface,'middle');
  }
  function foreground(c,s,surface) {
    const depth=s.height*.5-surface;
    proximity(c,s,surface,false,1-smooth(845,1150,depth));
    proximity(c,s,surface,true,smooth(900,1230,depth));
    JourneyPelagic.drawShoals(c,s,surface,'front');
  }
  return {get ready(){ return Promise.all([propsReady,terrainReady]); },resize,seabed,foreground};
})();
