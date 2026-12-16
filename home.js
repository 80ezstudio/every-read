const select = (selector) => document.querySelector(selector);
const all = (selector) => [...document.querySelectorAll(selector)];
const motion = matchMedia('(prefers-reduced-motion: no-preference)');
const animate = (target, keyframes, duration) => {
  if (!motion.matches || !target.animate) return;
  const animation = target.animate(keyframes, { duration, easing:'cubic-bezier(.18,.72,.2,1)' });
  return animation;
};

const menu = select('.menu');
menu.hidden = false;
function toggleMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}
menu.addEventListener('click', () => toggleMenu(menu.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('click', (event) => {
  if (!menu.contains(event.target)) toggleMenu(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    toggleMenu(false);
    menu.focus();
  }
});
select('.mast').addEventListener('focusout', event => {
  if (!event.currentTarget.contains(event.relatedTarget)) toggleMenu(false);
});

const chooser = select('#chooser');
if (chooser.showModal) {
  const options = select('.store-content').cloneNode(true);
  const playLink = options.querySelector('a[href*="play.google"]');
  playLink.href = playLink.href.replace('utm_content%3Dfooter','utm_content%3Dhero');
  chooser.append(options);
  for (const link of all('[data-download]')) {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      chooser.showModal();
      chooser.scrollTop = 0;
      animate(chooser, [{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],300);
    });
  }
  chooser.addEventListener('click', event => {
    if (event.target !== chooser) return;
    const {top, bottom, left, right} = chooser.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) chooser.close();
  });
}

// Animate only real details elements. Animating a browser's internal
// disclosure boxes during fragment navigation can interrupt the first click.
const folding = new Map();
const compact = matchMedia('(max-width: 700px)');
function clearFolds() {
  for (const animation of folding.values()) animation.cancel();
  folding.clear();
}
motion.addEventListener?.('change', clearFolds);
compact.addEventListener?.('change', clearFolds);

function changePanels(items, update) {
  if (!items.length || !motion.matches || !items[0].animate) return update();
  const from = items.map(item => item.getBoundingClientRect().height);
  for (const item of items) {
    folding.get(item)?.cancel();
    folding.delete(item);
  }
  update();
  const to = items.map(item => item.getBoundingClientRect().height);
  items.forEach((item,i) => {
    if (Math.abs(to[i] - from[i]) < 1) return;
    const fold = item.animate([
      {height:from[i]+'px',overflow:'hidden'},
      {height:to[i]+'px',overflow:'hidden'}
    ], {duration:390, easing:'cubic-bezier(.32,.04,.2,1)'});
    folding.set(item, fold);
    fold.onfinish = () => {
      if (folding.get(item) === fold) folding.delete(item);
    };
    if (item.open) animate(item.querySelector('p'), [
      {opacity:0, transform:'translateY(6px)'},
      {opacity:1, transform:'none'}
    ], 425);
  });
}
for (const item of all('.questions details')) {
  item.querySelector('summary').addEventListener('click', event => {
    if (!motion.matches) return;
    event.preventDefault();
    changePanels([item], () => { item.open = !item.open; });
  });
}

const chapters = all('.chapter-list details');
const tour = select('.tour');
const device = select('.tour-phone');
const display = select('.tour-display');
const retry = select('.tour-display .retry');
const counter = select('#counter');
let current = 0;
let screen = select('#tour-image');
const previews = [Promise.resolve(screen)];
let destination = screen;
let direction = 1;
let turn;
let request = 0;

// Only fetch a chapter when selected. Keep its decoded image for the return trip.
async function preview(chapter) {
  const image = new Image(850, 1847);
  image.className = 'screen';
  image.alt = chapter.dataset.alt;
  image.src = 'media/' + chapter.dataset.screen + '.webp';
  if (image.decode) await image.decode();
  else if (!image.complete) await new Promise((resolve, reject) => {
    image.onload = resolve;
    image.onerror = reject;
  });
  if (!image.naturalWidth) throw new Error('Missing preview');
  return image;
}

function setScreen(image) {
  screen.removeAttribute('id');
  screen.setAttribute('aria-hidden', 'true');
  image.id = 'tour-image';
  image.removeAttribute('aria-hidden');
  screen = image;
}

function endTurn() {
  if (!turn) return;
  turn.animations[0].onfinish = null;
  turn.animations.forEach(a => a.cancel());
  turn.other.remove();
  turn.upper.classList.remove('turning');
  turn = null;
  present();
}

function present() {
  if (destination === screen) return;
  if (turn) {
    // Reverse in place, or finish quickly and skip straight to the latest request.
    if (destination === turn.other) {
      turn.other = screen;
      setScreen(destination);
      turn.animations.forEach(a => a.reverse());
    } else {
      turn.animations.forEach(a => a.updatePlaybackRate(3 * Math.sign(a.playbackRate)));
    }
    return;
  }
  const old = screen;
  display.prepend(destination);
  setScreen(destination);
  if (!motion.matches || !screen.animate || !old.naturalWidth) {
    old.remove();
    return;
  }
  // The top sheet travels across the glass while the layer beneath moves a shorter distance.
  const [upper, lower] = direction > 0 ? [screen, old] : [old, screen];
  upper.classList.add('turning');
  const timing = { duration: 475, easing: 'cubic-bezier(.38,.04,.22,1)', fill: 'both' };
  const move = frames => direction > 0 ? frames : frames.reverse();
  const animations = [
    upper.animate(move([{transform:'translateX(100%)'}, {transform:'none'}]), timing),
    lower.animate(move([{transform:'none',opacity:1}, {transform:'translateX(-24%)',opacity:.64}]), timing)
  ];
  turn = { other: old, upper, animations };
  animations[0].onfinish = endTurn;
}

async function showChapter(index) {
  const ticket = ++request;
  direction = index >= current ? 1 : -1; // Determine direction before wrapping.
  current = (index + chapters.length) % chapters.length;
  const setChapter = () => chapters.forEach((item, i) => { item.open = i === current; });
  if (compact.matches || chapters[current].open) setChapter();
  else changePanels(chapters, setChapter);
  counter.textContent = (current + 1) + ' of ' + chapters.length;
  destination = screen;
  display.setAttribute('aria-busy', 'true');
  try {
    const next = await (previews[current] ??= preview(chapters[current]));
    if (ticket !== request) return;
    retry.hidden = true;
    destination = next;
  } catch {
    if (ticket !== request) return;
    previews[current] = null;
    retry.hidden = false;
    screen.setAttribute('aria-hidden', 'true');
  }
  display.removeAttribute('aria-busy');
  if (retry.hidden) {
    screen.removeAttribute('aria-hidden');
    present();
  }
}

retry.addEventListener('click', () => showChapter(current));
motion.addEventListener?.('change', () => { if (!motion.matches) endTurn(); });
chapters.forEach((item,i) => item.querySelector('summary').addEventListener('click', e => {
  e.preventDefault();
  showChapter(i);
}));
all('[data-step]').forEach(b => b.addEventListener('click', () => showChapter(current + Number(b.dataset.step))));
tour.addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey || !['ArrowLeft','ArrowRight'].includes(e.key)) return;
  e.preventDefault();
  showChapter(current + (e.key === 'ArrowRight' ? 1 : -1));
  if (e.target.matches('summary')) chapters[current].querySelector('summary').focus({preventScroll:true});
});
let swipe;
device.addEventListener('touchstart', event => {
  swipe = event.touches.length === 1 ? event.touches[0] : null;
}, {passive:true});
device.addEventListener('touchcancel', () => { swipe = null; }, {passive:true});
device.addEventListener('touchend', event => {
  if (!swipe) return;
  const dx = event.changedTouches[0].clientX - swipe.clientX;
  const dy = event.changedTouches[0].clientY - swipe.clientY;
  if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.5) showChapter(current + (dx < 0 ? 1 : -1));
  swipe = null;
}, {passive:true});
select('[data-yearbook]').addEventListener('click', () => showChapter(chapters.findIndex(c => c.dataset.screen === 'pro-yearbook')));
select('.arrows').hidden = false;
tour.classList.add('ready');
showChapter(0);

const another = select('#another');
const question = select('.prompt blockquote');
const prompts = [question.textContent, 'Which decision did you understand but disagree with?', 'What did another reader notice that you missed?', 'Which passage would you revisit?', 'Whose voice was missing?', 'Where did your attention sharpen?', 'What image will stay with you?', 'What changed between your first and final impression?'];
// Reserve the tallest prompt in this font and width. No measurements needed
// on a tap, even after a line wraps or the reader changes their text size.
for (const text of prompts) {
  const measure = document.createElement('span');
  measure.textContent = text;
  measure.setAttribute('aria-hidden','true');
  measure.className = 'measure';
  question.before(measure);
}
let promptIndex = 0;
let pageTurn;
another.hidden = false;
another.addEventListener('click', () => {
  promptIndex = (promptIndex + 1) % prompts.length;
  pageTurn?.cancel();
  question.textContent = prompts[promptIndex];
  pageTurn = animate(question, [
    {opacity:0,transform:'perspective(700px) rotateX(-28deg) translateY(12px)'},
    {opacity:1,transform:'perspective(700px) rotateX(0deg) translateY(0)'}
  ], 510);
});
motion.addEventListener?.('change', () => { if (!motion.matches) pageTurn?.cancel(); });

// Only play the short entrances once. Everything is visible by default.
if (motion.matches && window.IntersectionObserver) {
  const entrances = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entrances.unobserve(entry.target);
      entry.target.classList.add('arrived');
    }
  },{threshold:.1});
  all('.plan-cols ul,.club>img,.prompt').forEach(section => entrances.observe(section));
}
