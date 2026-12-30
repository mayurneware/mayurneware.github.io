const byId = id => document.getElementById(id);
const mark = byId('logo').getContext('2d');
mark.strokeStyle = '#ffcd46';
mark.lineWidth = 15;
mark.lineJoin = 'bevel';
mark.stroke(new Path2D('M10 94V9L49 65L87 9V94M87 9L167 91V6'));

// A twisted ribbon with a closed, elliptical cross-section.
const canvas = byId('knot');
const pen = canvas.getContext('2d');
const tau = 2 * Math.PI;
const samples = 216;
const strands = 44;
const mesh = Array.from({length: samples}, (_, i) => {
  const angle = i*tau/samples;
  const twist = 2*angle + .46;
  const radius = 2.28 + .21*Math.sin(3*angle);
  return Array.from({length: strands}, (_, j) => {
    const phase = tau*j/strands;
    const major = 1.03*Math.cos(phase);
    const minor = .4*Math.sin(phase);
    const r = radius + major*Math.cos(twist) - minor*Math.sin(twist);
    const z = major*Math.sin(twist) + minor*Math.cos(twist) + .66*Math.cos(3*angle);
    return [r*Math.cos(angle), r*Math.sin(angle), z];
  });
});
let yaw = .22;
let tilt = -.19;
let spin = -.48;
const emblem = new Path2D('M10 94V9L49 65L87 9V94M87 9L167 91V6');
function drawSignature() {
  pen.save();
  pen.scale(.0082,.0082);
  pen.translate(-90,-50);
  pen.lineJoin = 'bevel';
  pen.lineWidth = 14;
  const gold = pen.createLinearGradient(20,0,110,110);
  gold.addColorStop(0,'#ffcd54');
  gold.addColorStop(.48,'#fff3c6');
  gold.addColorStop(1,'#e9a52c');
  pen.strokeStyle = gold;
  pen.shadowColor = '#ffb63670';
  pen.shadowBlur = canvas.width*.038;
  pen.stroke(emblem);
  pen.restore();
}
function halo() {
  const glow = pen.createRadialGradient(0,0,0,0,0,3.75);
  glow.addColorStop(0,'#f2a12b1c');
  glow.addColorStop(.35,'#100f0e36');
  glow.addColorStop(.72,'#d9982b12');
  glow.addColorStop(1,'#13121600');
  pen.fillStyle = glow;
  pen.fillRect(-4,-4,8,8);
  pen.strokeStyle = '#efbd6044';
  pen.lineWidth = .009;
  pen.beginPath();
  pen.arc(0,0,3.52,0,tau);
  pen.stroke();
  for (let i=0;i<120;i++) {
    const angle = tau*i/120;
    const x = Math.cos(angle), y = Math.sin(angle);
    const length = i%10 === 0 ? .115 : .035;
    pen.beginPath();
    pen.moveTo(x*3.59,y*3.59);
    pen.lineTo(x*(3.59+length),y*(3.59+length));
    pen.stroke();
  }
}
function render() {
  const scale = Math.min(canvas.width,canvas.height)/7.65;
  const azimuth = yaw + .15*Math.sin(2*spin + .96);
  const elevation = tilt + .14*Math.sin(3*spin + 1.44);
  const a = Math.cos(azimuth), b = Math.sin(azimuth);
  const c = Math.cos(elevation), d = Math.sin(elevation);
  pen.resetTransform();
  pen.clearRect(0,0,canvas.width,canvas.height);
  pen.translate(canvas.width/2,canvas.height/2);
  pen.scale(scale,scale);
  halo();
  pen.rotate(spin);
  const rings = mesh.map(points => points.map(([x,y,z]) => {
    const depth = z*a - x*b;
    const height = y*c - depth*d;
    const distance = y*d + depth*c;
    const perspective = 13/(13-distance);
    return [(x*a + z*b)*perspective,height*perspective,distance];
  }));
  const strips = rings.map((points,i) => ({
    points, next:rings[(i+1)%samples], i,
    depth:(points[0][2]+points[strands/2][2])/2
  }));
  strips.sort((left,right) => left.depth-right.depth);
  let signed = false;
  const lx = 3*Math.cos(spin) + 2*Math.sin(spin);
  const ly = 2*Math.cos(spin) - 3*Math.sin(spin);
  const light = pen.createLinearGradient(-lx,-ly,lx,ly);
  light.addColorStop(0,'#b57b23');
  light.addColorStop(.23,'#fff3bb');
  light.addColorStop(.42,'#eba82f');
  light.addColorStop(.63,'#ffc551');
  light.addColorStop(.8,'#fff2b1');
  light.addColorStop(1,'#ae7018');
  for (const {points,next,depth,i} of strips) {
    if (!signed && depth >= 0) {
      pen.save();
      pen.rotate(-spin);
      drawSignature();
      pen.restore();
      signed = true;
    }
    pen.beginPath();
    const cross = i%4 === 0;
    for (let j=0;j<strands;j++) {
      const p = points[j], q = next[j], s = points[(j+1)%strands];
      pen.moveTo(q[0],q[1]);
      pen.lineTo(p[0],p[1]);
      if (cross) pen.lineTo(s[0],s[1]);
    }
    pen.strokeStyle = light;
    pen.globalAlpha = Math.min(.98,Math.max(.19,.62 + depth*.24));
    pen.lineWidth = .012 + .003*depth;
    pen.stroke();
    pen.globalAlpha = 1;
  }
}

new ResizeObserver(() => {
  const ratio = Math.min(devicePixelRatio,2);
  canvas.width = Math.round(canvas.clientWidth*ratio);
  canvas.height = Math.round(canvas.clientHeight*ratio);
  render();
}).observe(canvas);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const motion = byId('motion');
let paused = reduced.matches;
const visible = new Set();
const scenes = new Map();
let previous = 0;
let frame;
function animate(now) {
  if (now-previous >= 40) {
    const elapsed = Math.min(now-previous,60)/1000;
    previous = now;
    for (const target of visible) scenes.get(target)(elapsed);
  }
  frame = requestAnimationFrame(animate);
}
function updateMotion() {
  cancelAnimationFrame(frame);
  scheduleTimeline();
  motion.textContent = paused ? 'Play' : 'Pause';
  motion.setAttribute('aria-label',motion.textContent+' portfolio animations');
  if (visible.size && !paused && !document.hidden) frame = requestAnimationFrame(animate);
}
const visibility = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.isIntersecting) visible.add(entry.target);
    else visible.delete(entry.target);
  }
  updateMotion();
});
document.addEventListener('visibilitychange',updateMotion);
scenes.set(canvas,elapsed => {
  spin += elapsed*.19;
  render();
});
visibility.observe(canvas);
reduced.onchange = () => { paused = reduced.matches; updateMotion(); };
motion.onclick = () => { paused = !paused; updateMotion(); };
let drag;
canvas.onpointerdown = event => {
  if (!event.isPrimary) return;
  canvas.setPointerCapture(event.pointerId);
  drag = event;
};
canvas.onlostpointercapture = () => { drag = null; };
canvas.onpointermove = event => {
  if (!drag || drag.pointerId !== event.pointerId) return;
  yaw += (event.clientX-drag.clientX)*.012;
  tilt += (event.clientY-drag.clientY)*.012;
  drag = event;
  render();
};
canvas.onkeydown = event => {
  if (event.key === ' ') motion.click();
  else if (event.key === 'ArrowRight') yaw += .15;
  else if (event.key === 'ArrowLeft') yaw -= .15;
  else if (event.key === 'ArrowUp') tilt -= .15;
  else if (event.key === 'ArrowDown') tilt += .15;
  else return;
  event.preventDefault();
  render();
};

const steps = [
  [1,'Ready','Ready','Both requests want one seat.','Send both requests'],
  [1,'Lock acquired','Waiting','A locks the tour row. B must wait before reading capacity.','Check capacity'],
  [1,'Capacity verified','Waiting','A finds one seat and calculates the total using the stored tour price.','Commit booking'],
  [0,'Confirmed','Lock acquired','A saves the booking and seat change together. The commit releases the lock to B.','Check request B'],
  [0,'Confirmed','409 Conflict','B sees zero seats. The server rejects B without saving another booking.','Run again']
];
let step = 0;
function showStep(index) {
  step = index;
  document.querySelector('.demo').dataset.step = index;
  document.querySelector('.race b').textContent = steps[index][0] ? '1 seat' : '0 seats';
  ['seats','first','second','status','next'].forEach((id,i) => {
    byId(id).textContent = steps[index][i];
  });
}
byId('next').onclick = () => showStep(step === steps.length-1 ? 1 : step+1);
byId('reset').onclick = () => showStep(0);
byId('print').onclick = () => window.print();
const groups = [...document.querySelectorAll('details')];
let openGroups;
window.onbeforeprint = () => {
  openGroups = groups.filter(group => group.open);
  groups.forEach(group => group.open = true);
};
window.onafterprint = () => groups.forEach(group => group.open = openGroups.includes(group));

// Each drawing uses its own fixed coordinate system and scales with its column.
function drawing(id) {
  const ctx = byId(id).getContext('2d');
  const {width, height} = ctx.canvas;
  ctx.translate(width/2,height/2);
  const gradient = ctx.createLinearGradient(-width/2,0,width/2,0);
  gradient.addColorStop(0,'#b78129');
  gradient.addColorStop(.38,'#ffe19b');
  gradient.addColorStop(.75,'#ffbe39');
  gradient.addColorStop(1,'#976824');
  ctx.strokeStyle = gradient;
  return function line(points, opacity=.55, weight=1.6) {
    ctx.globalAlpha = opacity;
    ctx.lineWidth = weight;
    ctx.beginPath();
    for (const [x,y] of points) ctx.lineTo(x,y);
    ctx.stroke();
  };
}
function curve(count, point) {
  return Array.from({length:count+1}, (_,i) => point(i/count));
}
function registerScene(id, draw) {
  const target = byId(id);
  const ctx = target.getContext('2d');
  const line = drawing(id);
  let time = 0;
  function paint(elapsed) {
    time += elapsed;
    ctx.clearRect(-target.width/2,-target.height/2,target.width,target.height);
    draw(line,time);
  }
  paint(0);
  scenes.set(target,paint);
  visibility.observe(target);
}
function terrainPoint(u,v,time) {
  const x = (u-.5)*720 + (v-.5)*135;
  const ridge = Math.exp(-0.5*((u-.48)*4)**2);
  const drift = .19*Math.sin(time*.42 + u*3);
  const swell = 12*Math.sin(time*.57 - u*6 + v*3);
  const y = 210*v-30 - ridge*(104+116*Math.sin(7*v+u*6+drift)+swell) + 33*Math.cos(u*10+v*3);
  return [x,y];
}
registerScene('terrain',(line,time)=>{
  for (let i=0;i<=34;i++) {
    line(curve(90,u=>terrainPoint(u,i/34,time)),.62);
    line(curve(70,v=>terrainPoint(i/34,v,time)),.34);
  }
});

// Project meridians about a tilted polar axis. Fade the far side of the grid.
const inclination = .24;
function project(latitude, longitude) {
  const radius = 200*Math.cos(latitude);
  const height = 200*Math.sin(latitude);
  const depth = radius*Math.cos(longitude);
  return [radius*Math.sin(longitude),height*Math.cos(inclination)+depth*Math.sin(inclination)];
}
const latitudes = Array.from({length:17},(_,i)=>
  curve(96,t=>project((i-8)*tau/36,t*tau)));
const routes = [-.42,.27].map(slope=>curve(180,t=>{
  const x = 370*Math.cos(t*tau);
  return [x,68*Math.sin(t*tau)+slope*x];
}));
registerScene('globe',(line,time)=>{
  const spinAngle = time*tau/52;
  line(curve(128,t=>[200*Math.cos(t*tau),200*Math.sin(t*tau)]),.64,2);
  for (const circle of latitudes) line(circle,.31);
  for (let i=0;i<32;i++) {
    const longitude = i*tau/32+spinAngle;
    line(curve(60,t=>project((t-.5)*Math.PI,longitude)),.36+.22*Math.cos(longitude));
  }
  for (const route of routes) line(route,.85,2.4);
  for (const start of [-270,142,299]) {
    const angle = Math.acos(start/370)+time*.082;
    const x = 370*Math.cos(angle);
    const y = -.42*x+68*Math.sin(angle);
    line(curve(28,t=>[x+5*Math.cos(t*tau),y+5*Math.sin(t*tau)]),1,9);
  }
});
registerScene('layers',(layer,time)=>{
  groups.forEach((group,index)=>{
    const phase = time*tau/9-index*.68;
    const y = index*62-155+11*Math.sin(phase);
    const active = group.open;
    const diamond = radius => [[-radius,y],[0,y-radius*.41],[radius,y],[0,y+radius*.41],[-radius,y]];
    layer(diamond(275),active ? 1 : .51+.09*Math.cos(phase),active ? 4 : 2);
    for(let r=20;r<275;r+=16) {
      const sheen = .5+.5*Math.cos(phase-r*.019);
      layer(diamond(r),active ? .38+.24*sheen : .07+.05*sheen);
    }
  });
});
// Redraw at the current phase so selection also works with motion paused.
groups.forEach(group=>group.addEventListener('toggle',()=>scenes.get(byId('layers'))(0)));

const starContours = Array.from({length:14},(_,i)=>
  curve(10,t=>{
    const radius = (67+26*Math.cos(t*tau*5))*(1-i*.045);
    const angle = t*tau-Math.PI/2+i*.014;
    return [radius*Math.cos(angle),radius*Math.sin(angle)];
  }));
const starContext = byId('award').getContext('2d');
registerScene('award',(line,time)=>{
  starContext.save();
  starContext.rotate(.055*Math.sin(time*tau/10));
  const highlight = 145*Math.sin(time*tau/12);
  const gold = starContext.createLinearGradient(highlight-55,-24,highlight+55,24);
  gold.addColorStop(0,'#dc9a29');
  gold.addColorStop(.32,'#ffcd54');
  gold.addColorStop(.5,'#fff7d0');
  gold.addColorStop(.68,'#ffdb72');
  gold.addColorStop(1,'#e8ad3c');
  starContext.strokeStyle = gold;
  for(const contour of starContours) line(contour,.9,2);
  starContext.restore();
});
registerScene('waves',(line,time)=>{
  for(let i=0;i<60;i++) {
    line(curve(150,t=>[
      1200*t-600,
      (i-30)*4+118*Math.sin(7*t+i*.052-time*.21)+46*Math.sin(13*t-i*.06-time*.34)
    ]),.55,1.35);
  }
});
// Keep the original values available to screen readers and print throughout.
const results = document.querySelector('.results');
const counters = Array.from(results.querySelectorAll('strong'), element => {
  const label = element.textContent;
  const target = Number(label.match(/\d+/)[0]);
  const display = document.createElement('span');
  display.setAttribute('aria-hidden','true');
  display.className = 'count';
  element.append(display);
  return {display, label, target};
});
function showResults(progress) {
  for (const {display,label,target} of counters) {
    const value = Math.round(target*progress);
    display.textContent = label.replace(/\d+/,String(value));
  }
}
const resultObserver = new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) return;
  resultObserver.disconnect();
  if (paused || reduced.matches) return;
  const start = performance.now();
  function count(now) {
    const fraction = Math.max(0,(now-start)/1250);
    if (fraction >= 1 || paused || reduced.matches) {
      results.classList.remove('counting');
      counters.forEach(({display}) => display.remove());
      return;
    }
    showResults(1-(1-fraction)**2);
    requestAnimationFrame(count);
  }
  results.classList.add('counting');
  count(start);
});
resultObserver.observe(results);

const timeline = document.querySelector('.assignments');
const assignments = [...timeline.querySelectorAll('article')];
const dates = assignments.map(article=>article.querySelector('.meta'));
let timelineFrame;
function drawTimeline() {
  timelineFrame = null;
  // Anchor the rail to the date lines, even when assignment text wraps.
  const centers = dates.map(date=>{
    const rect = date.getBoundingClientRect();
    return rect.top + rect.height/2;
  });
  const height = centers.at(-1)-centers[0];
  if (height <= 0) return;
  const still = paused || reduced.matches;
  const readingLine = window.innerHeight*.58;
  const progress = Math.min(1,Math.max(0,(readingLine-centers[0])/height));
  const active = centers.findLastIndex(center=>center<=readingLine);
  timeline.classList.toggle('static',still);
  timeline.style.setProperty('--rail-height',height+'px');
  timeline.style.setProperty('--progress',still ? 1 : progress);
  assignments.forEach((article,index)=>{
    article.classList.toggle('lit',still || index<=active);
    article.classList.toggle('current',!still && index===active);
  });
}
function scheduleTimeline() {
  if (!timelineFrame) timelineFrame = requestAnimationFrame(drawTimeline);
}
window.addEventListener('scroll',scheduleTimeline,{passive:true});
window.addEventListener('resize',scheduleTimeline);
new ResizeObserver(scheduleTimeline).observe(timeline);
scheduleTimeline();

const reveal = new IntersectionObserver(entries=>{
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    entry.target.classList.add('arrived');
    reveal.unobserve(entry.target);
  }
});
document.querySelectorAll('.art,.results p,.flow,.demo,.groups details').forEach(item=>reveal.observe(item));
