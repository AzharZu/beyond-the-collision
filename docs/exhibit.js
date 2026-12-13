(() => {
  const by = id => document.getElementById(id);
  const disk = by('disk'), probe = by('probe'), range = by('radius'), edges = by('edgeNote');
  const sourceName = 'NGC3198';
  const squareWithSign = n => n * Math.abs(n);
  const model = r => Math.sqrt(Math.max(0, squareWithSign(r[3]) + .5 * squareWithSign(r[4]) + .7 * squareWithSign(r[5])));
  const fmt = (n, decimals = 1) => {
    if (!formatter.has(decimals)) formatter.set(decimals,new Intl.NumberFormat('en',{maximumFractionDigits:decimals}));
    return formatter.get(decimals).format(n);
  };
  const bg = disk.getContext('2d'), fg = probe.getContext('2d');
  const edgeJump = by('edgeJump'), visual = by('visual');
  let points = [], picked = 0, metrics, galaxyImage, activeId = null, bearing = 0, scale = 200;
  const formatter = new Map();
  const fit = canvas => {
    const rect = canvas.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1,2);
    canvas.width = Math.max(1,Math.round(rect.width*dpr));
    canvas.height = Math.max(1,Math.round(rect.height*dpr));
    return {w:rect.width,h:rect.height,dpr,x:rect.width*.5,y:rect.height*.49,r:Math.min(rect.width,rect.height)*.425};
  };

  // Decorative face-on sketch; stars and arms are not sampled observations.
  function buildArt() {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 760;
    const ctx = canvas.getContext('2d');
    const R = 330, cx = 380, cy = 380;
    const TAU = Math.PI * 2;
    let state = 3198;
    const random = () => {
      state = (Math.imul(state,1664525)+1013904223) >>> 0;
      return state / 4294967296;
    };
    const spread = () => random()+random()+random()+random()-2;
    const put = (x,y,size,color) => {
      ctx.fillStyle = color;
      ctx.fillRect(x,y,size,size);
    };
    const halo = ctx.createRadialGradient(cx,cy,3,cx,cy,R*1.12);
    halo.addColorStop(0,'#efa98054');
    halo.addColorStop(.14,'#8e4d6e4a');
    halo.addColorStop(.47,'#48346540');
    halo.addColorStop(.8,'#30274320');
    halo.addColorStop(1,'#27213c00');
    ctx.fillStyle = halo;ctx.fillRect(0,0,760,760);
    for (let i=0;i<400;i++) {
      const x=random()*760,y=random()*760,s=random()*.95+.3;
      put(x,y,s,random()>.84?'#ffd8be95':'#beb4d348');
    }
    for (let i=0;i<8600;i++) {
      const f=Math.pow(random(),1.24), radius=(.035+.97*f)*R;
      const arm=Math.floor(random()*2)*Math.PI;
      const angle=arm+4.25*Math.log(1+f*1.62)-1.1+spread()*(.36+.34*f);
      const x=cx+radius*Math.cos(angle),y=cy+radius*Math.sin(angle);
      const t=random(),s=.36+Math.pow(random(),4)*2.7;
      const color=t>.966?'#fff2d1d0':t>.91?'#eeb0b995':t>.56?'#d2b4f590':t>.19?'#a68cca68':'#e6888b5e';
      put(x,y,s*(1-.22*f),color);
    }
    for (let i=0;i<2250;i++) {
      const d=Math.pow(random(),2.4)*R*.42,t=random()*TAU;
      put(cx+d*Math.cos(t),cy+d*Math.sin(t),.5+random()*1.35,random()>.37?'#ffc8a96c':'#fff2cfab');
    }
    const center=ctx.createRadialGradient(cx,cy,0,cx,cy,55);
    center.addColorStop(0,'#fff1cacc');
    center.addColorStop(.08,'#ffd4a9a3');
    center.addColorStop(.33,'#f5aa9570');
    center.addColorStop(1,'#ed998300');
    ctx.fillStyle=center;ctx.fillRect(cx-55,cy-55,110,110);
    return canvas;
  }

  function drawDisk() {
    if (!bg || !fg) return;
    const g = fit(disk);
    metrics = fit(probe);
    if (!galaxyImage) galaxyImage = buildArt();
    const d = g.r * (760/330);
    bg.setTransform(g.dpr,0,0,g.dpr,0,0);
    bg.clearRect(0,0,g.w,g.h);
    bg.drawImage(galaxyImage,g.x-d/2,g.y-d/2,d,d);
    drawProbe();
  }
  function drawProbe() {
    if (!fg || !metrics) return;
    const g=metrics;
    fg.setTransform(g.dpr,0,0,g.dpr,0,0);
    fg.clearRect(0,0,g.w,g.h);
    fg.lineWidth=1;
    fg.strokeStyle='#cbadf339';
    for (let i=1;i<=4;i++) {
      fg.beginPath();fg.arc(g.x,g.y,g.r*i/4,0,Math.PI*2);fg.stroke();
    }
    if (!points.length) return;
    const pos=points[picked][0]/points.at(-1)[0];
    const ring=Math.max(5,pos*g.r);
    const atEdge=picked===points.length-1;
    fg.strokeStyle=atEdge?'#ffa98f':'#ffe5d9dc';
    fg.lineWidth=1.3;
    fg.beginPath();fg.arc(g.x,g.y,ring,0,Math.PI*2);fg.stroke();
    fg.strokeStyle='#f8c4ad7f';fg.lineWidth=1;
    fg.setLineDash([2,4]);
    const dx=Math.cos(bearing),dy=Math.sin(bearing);
    fg.beginPath();fg.moveTo(g.x,g.y);fg.lineTo(g.x+dx*(g.r+6),g.y+dy*(g.r+6));fg.stroke();
    fg.setLineDash([]);
    fg.fillStyle='#ffb299';
    fg.beginPath();fg.arc(g.x+dx*ring,g.y+dy*ring,atEdge?5:3.8,0,Math.PI*2);fg.fill();
  }
  function set(index,announce=false) {
    if (!points.length) return;
    picked = Math.max(0,Math.min(points.length-1,index));
    const row = points[picked], prediction = model(row), gap = row[1]-prediction;
    range.value = picked;
    range.setAttribute('aria-valuetext', `${fmt(row[0],2)} kiloparsecs, measured ${fmt(row[1])}, model ${fmt(prediction)} kilometers per second`);
    by('observed').value = fmt(row[1]);
    by('modeled').value = fmt(prediction);
    by('radiusValue').value = `${fmt(row[0],2)} kpc`;
    by('floatingRadius').value = fmt(row[0],2);
    const rounded=fmt(Math.abs(gap));
    by('delta').textContent = Math.abs(gap)<.05 ? 'Measured and modeled speeds are almost equal here.' :
      `Measured speed is ${rounded} km/s ${gap>0?'higher':'lower'} here.`;
    const atEdge=picked === points.length-1;
    by('measuredBar').style.width = `${100*row[1]/scale}%`;
    by('modeledBar').style.width = `${100*prediction/scale}%`;
    visual.classList.toggle('reached-edge',atEdge);
    edgeJump.firstChild.nodeValue = atEdge ? 'Back to inner point ' : 'Jump to outermost point ';
    edgeJump.lastElementChild.textContent = atEdge ? '←' : '→';
    edges.hidden = !atEdge || !(prediction > 0 && row[1] > prediction*2);
    if (!edges.hidden) by('edgeFactor').textContent = `${fmt(row[1]/prediction)}× the predicted speed`;
    by('openData').href = `atlas.html?galaxy=${sourceName}&radius=${row[0]}`;
    drawProbe();
    if(announce) by('status').textContent = range.getAttribute('aria-valuetext');
  }
  function samplePointer(event,announce) {
    if (!points.length || !metrics) return;
    const rect=probe.getBoundingClientRect(), x=event.clientX-rect.left, y=event.clientY-rect.top;
    const dx=x-metrics.x, dy=y-metrics.y, distance=Math.hypot(dx,dy);
    if (distance > 3) bearing=Math.atan2(dy,dx);
    const position=Math.min(1,distance/metrics.r)*points.at(-1)[0];
    const i=points.reduce((best,row,j)=>Math.abs(row[0]-position)<Math.abs(points[best][0]-position)?j:best,0);
    set(i,announce);
  }
  probe.addEventListener('pointerdown',e=>{
    if (activeId!==null || (e.pointerType==='mouse' && e.button!==0)) return;
    activeId=e.pointerId;
    probe.setPointerCapture(e.pointerId);
    samplePointer(e,false);
  });
  probe.addEventListener('pointermove',e=>{ if(e.pointerId===activeId) samplePointer(e,false); });
  probe.addEventListener('pointerup',e=>{ if(e.pointerId===activeId) {samplePointer(e,true);activeId=null;} });
  for(const event of ['pointercancel','lostpointercapture']) probe.addEventListener(event,e=>{if(e.pointerId===activeId)activeId=null;});
  range.addEventListener('input',()=>set(Number(range.value)));
  edgeJump.addEventListener('click',()=>{bearing=0;set(picked===points.length-1?0:points.length-1,true);});
  drawDisk();
  if (typeof ResizeObserver==='function') new ResizeObserver(drawDisk).observe(probe.parentElement);
  else window.addEventListener('resize',drawDisk);

  fetch('sparc-data.json').then(r=>{
    if (!r.ok) throw new Error('Data unavailable');
    return r.json();
  }).then(data=>{
    points=(data[sourceName]||[]).filter(r=> Array.isArray(r) && r.length===6 && r.every(Number.isFinite) && r[0]>0 && r[1]>=0 && r[2]>=0).sort((a,b)=>a[0]-b[0]);
    if(!points.length) throw new Error('Missing galaxy');
    scale=Math.max(25,25*Math.ceil(Math.max(...points.map(r=>Math.max(r[1],model(r))))/25));
    range.max=points.length-1; range.disabled=edgeJump.disabled=false;
    set(0);
  }).catch(()=>{
    by('delta').textContent = 'Could not load the measured curve. Reload, or open the SPARC source above.';
    by('status').textContent = by('delta').textContent;
  });
})();
