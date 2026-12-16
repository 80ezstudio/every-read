// Decorative choreography only. All content and controls also work without it.
(() => {
  const sky = document.querySelector('.sky');
  const button = document.querySelector('.motion-control');
  if (!sky.animate || !window.ResizeObserver || !window.IntersectionObserver) return;

  const hero = sky.parentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia('(max-width: 700px)');
  const chooser = document.querySelector('#chooser');
  const timeline = [];
  const loop = 12400;
  let active = false;
  let paused = false;

  // Pause at the current frame, including when the window or scene is hidden.
  function sync() {
    const play = active && !paused && !document.hidden && !chooser.open;
    for (const animation of timeline) {
      if (play && animation.playState !== 'running') animation.play();
      if (!play && animation.playState !== 'paused') animation.pause();
    }
  }
  button.addEventListener('click', () => {
    paused = !paused;
    button.classList.toggle('paused', paused);
    button.title = paused ? 'Play sky animation' : 'Pause sky animation';
    button.setAttribute('aria-label', button.title);
    sync();
  });
  document.addEventListener('visibilitychange', sync);
  new MutationObserver(sync).observe(chooser, {attributes:true, attributeFilter:['open']});
  new IntersectionObserver(([entry]) => {
    active = entry.isIntersecting;
    sync();
  }).observe(hero);

  function make(className) {
    const element = document.createElement('i');
    element.className = className;
    sky.append(element);
    return element;
  }
  function run(element, frames, duration, delay = 0, ease = 'linear') {
    const anim = element.animate(frames, { duration, delay, easing:ease, iterations:Infinity });
    timeline.push(anim);
  }

  // Sample paths only when the artwork changes size. The browser interpolates
  // transform and opacity on its own clock, with no per-frame layout or JS.
  function route(d) {
    const path = document.createElementNS('http://www.w3.org/2000/svg','path');
    path.setAttribute('d', d);
    const length = path.getTotalLength();
    const points = [];
    const samples = 84;
    for (let i=0; i<=samples; i++) {
      const t = i / samples;
      const u = t - .46 * Math.sin(2*Math.PI*t)/(2*Math.PI);
      const dist = u * length;
      const a = path.getPointAtLength(dist);
      const b = path.getPointAtLength(Math.min(dist + 3, length));
      const bearing = Math.atan2(b.y - a.y, b.x - a.x) * 180/Math.PI + 90;
      points.push({t, a, bearing});
    }
    return points;
  }

  function flight(element, points, start, span, scale, butterfly = false) {
    const frames = [];
    for (const {t, a, bearing} of points) {
      const roll = butterfly ? (bearing > 180 ? bearing-360 : bearing)*.64 : 112*t;
      const visibility = Math.min(1, t/.115, (1-t)/.16);
      const size = scale * (.25 + .75*visibility) * (butterfly ? 1 : .86 + .14*Math.cos(t*25));
      frames.push({
        offset: t * span/loop, opacity:visibility,
        transform:'translate3d('+a.x+'px,'+a.y+'px,0) rotate('+roll+'deg) scale('+size+')'
      });
    }
    frames.push({...frames[frames.length-1],offset:1});
    run(element, frames, loop, start);
  }

  function compose() {
    const time = timeline[0]?.currentTime || 0;
    timeline.splice(0).forEach(a => a.cancel());
    sky.querySelectorAll('.dust,.glint').forEach(el => el.remove());
    sky.hidden = button.hidden = still.matches;
    if (still.matches) return;

    const w = hero.clientWidth, h = hero.clientHeight;
    const phone = narrow.matches;
    // Match the two bottom-aligned picture sources, including object-fit: cover.
    const s = phone ? Math.max(w/899,h/1750) : w/1487;
    const x0 = (w - s*(phone ? 899 : 1487))/2;
    const y0 = h - s*(phone ? 1750 : 1058);
    const pt = (x,y) => (x0+x*s)+' '+(y0+y*s);
    function light(el, x, y, duration, delay, brightness) {
      el.style.left = (x0+x*s)+'px';
      el.style.top = (y0+y*s)+'px';
      run(el, [
        {opacity:0,transform:'rotate(-23deg) scale(.35)'},
        {opacity:brightness,transform:'rotate(0deg) scale(1)',offset:.39},
        {opacity:0,transform:'rotate(23deg) scale(.35)',offset:.84},
        {opacity:0,transform:'rotate(23deg) scale(.35)'}
      ],duration,delay,'ease-in-out');
    }
    const moon = phone ? [821,243] : [1313,192];
    const stars = phone ? [[765,284],[782,234]] : [[1246,246],[1275,280],[1274,201]];
    light(sky.querySelector('.moonlight'),...moon,6400,-900,.86);
    light(sky.querySelector('.lantern'),...(phone ? [72,1413] : [180,814]),4600,-1300,.9);
    stars.forEach(([x,y],i) => light(make('glint'),x,y,3520+600*i,-500-1250*i,.98));

    // Leave a clear lane above the type on a phone, even with taller text.
    const mast = hero.querySelector('.mast').offsetHeight;
    const gap = hero.querySelector('h1').offsetTop-mast;
    const lane = (x,y) => (x*w)+' '+(mast+gap*y);
    const paper = route(phone
      ? 'M'+lane(.035,.83)+' C'+lane(.23,-.16)+' '+lane(.36,.94)+' '+lane(.54,.53)+' S'+lane(.76,.08)+' '+lane(.9,.61)
      : 'M'+pt(1158,654)+' C'+pt(1184,529)+' '+pt(1350,595)+' '+pt(1397,458)+' S'+pt(1295,350)+' '+pt(1348,209));
    const streak = route(phone
      ? 'M'+lane(.94,.62)+' C'+lane(.72,-.17)+' '+lane(.43,.94)+' '+lane(.25,.48)+' S'+lane(.09,.31)+' '+lane(.035,.8)
      : 'M'+pt(396,622)+' C'+pt(250,581)+' '+pt(103,485)+' '+pt(30,340)+' C'+pt(-53,162)+' '+pt(161,109)+' '+pt(362,184));
    flight(sky.querySelector('.flight'),paper,phone ? 340 : 540,phone ? 4950 : 6200,1,true);
    const start = phone ? 6550 : -320;
    const span = phone ? 3670 : 4900;
    flight(sky.querySelector('.firefly'),streak,start,span,1);
    for (let i=1; i<=6; i++) {
      flight(make('dust'),streak,start+i*86,span,1.1-i*.133);
    }
    // A second, softer glint on the longer dotted arc of the wide illustration.
    if (!phone) {
      const arc = route('M'+pt(1097,614)+' C'+pt(1223,584)+' '+pt(1417,545)+' '+pt(1460,427)+' Q'+pt(1493,337)+' '+pt(1321,317));
      flight(make('glint'),arc,6850,3950,.89);
      for (let i=1; i<=3; i++) flight(make('dust'),arc,6850+i*104,3950,.95-i*.19);
    }
    const ease = 'cubic-bezier(.42,0,.25,1)';
    sky.querySelectorAll('.leaf').forEach((el,i) => {
      const fold = degrees => ({transform:'rotateY('+(i ? -degrees : degrees)+'deg)',easing:ease});
      run(el,[fold(12),fold(71),fold(4),fold(47),fold(12)],1310,i*24);
    });
    if (time) timeline.forEach(a => { a.currentTime = time; });
    sync();
  }

  still.addEventListener?.('change', compose);
  new ResizeObserver(compose).observe(hero);
})();
