const select = (selector) => document.querySelector(selector);
const all = (selector) => [...document.querySelectorAll(selector)];
const motion = matchMedia('(prefers-reduced-motion: no-preference)');
const animate = (target, keyframes, duration) => {
  if (motion.matches && target.animate) target.animate(keyframes, { duration, easing: 'ease-out' });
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
      animate(chooser, [{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],210);
    });
  }
  chooser.addEventListener('click', event => {
    if (event.target !== chooser) return;
    const {top, bottom, left, right} = chooser.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) chooser.close();
  });
}

// A narrow desktop window can look like a phone. Keep a way to scan from it.
all('.qr-toggle').forEach((toggle, i) => {
  const options = toggle.closest('.store-content');
  const codes = options.querySelectorAll('.qr');
  codes.forEach((code, k) => { code.id = 'qr-' + i + '-' + k; });
  toggle.setAttribute('aria-controls', [...codes].map(code => code.id).join(' '));
  toggle.hidden = false;
  toggle.addEventListener('click', () => {
    const expanded = options.classList.toggle('show-codes');
    toggle.setAttribute('aria-expanded', String(expanded));
    toggle.textContent = expanded ? 'Hide QR codes' : 'Show QR codes';
  });
});

const chapters = all('.chapter-list details');
const tour = select('.tour');
const screen = select('#tour-image');
let current = 0;
function showChapter(index) {
  const previous = current;
  current = (index + chapters.length) % chapters.length;
  chapters.forEach((item, i) => { item.open = i === current; });
  const chapter = chapters[current];
  const {screen: file, alt} = chapter.dataset;
  select('#counter').textContent = (current + 1) + ' of ' + chapters.length;
  screen.alt = alt;
  screen.src = 'media/' + file + '.webp';
  if (previous === current) return;
  const sign = current > previous ? 1 : -1;
  animate(screen,[{opacity:.4, transform:'perspective(850px) rotateY(' + sign*18 + 'deg)'},{opacity:1,transform:'none'}],350);
  animate(chapter.querySelector('p'),[{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],280);
}
chapters.forEach((item,i) => item.querySelector('summary').addEventListener('click', e => {
  e.preventDefault();
  showChapter(i);
}));
all('[data-step]').forEach(b => b.addEventListener('click', () => showChapter(current + Number(b.dataset.step))));
tour.addEventListener('keydown', e => {
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  e.preventDefault();
  showChapter(current + (e.key === 'ArrowRight' ? 1 : -1));
  if (e.target.matches('summary')) chapters[current].querySelector('summary').focus({preventScroll:true});
});
let swipe;
const device = select('.tour-phone');
device.addEventListener('touchstart', event => { swipe = event.touches[0]; }, {passive:true});
device.addEventListener('touchend', event => {
  if (!swipe) return;
  const dx = event.changedTouches[0].clientX - swipe.clientX;
  const dy = event.changedTouches[0].clientY - swipe.clientY;
  if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) showChapter(current + (dx < 0 ? 1 : -1));
  swipe = null;
}, {passive:true});
select('[data-yearbook]').addEventListener('click', () => showChapter(chapters.findIndex(c => c.dataset.screen === 'pro-yearbook')));
select('.arrows').hidden = false;
tour.classList.add('ready');
showChapter(0);

const another = select('#another');
const question = select('.prompt blockquote');
const prompts = [question.textContent, 'Which decision did you understand but disagree with?', 'What did another reader notice that you missed?', 'Which passage would you revisit?', 'Whose voice was missing?', 'Where did your attention sharpen?', 'What image will stay with you?', 'What changed between your first and final impression?'];
let promptIndex = 0;
another.hidden = false;
another.addEventListener('click', () => {
  promptIndex = (promptIndex + 1) % prompts.length;
  question.textContent = prompts[promptIndex];
  animate(question,[{opacity:0,transform:'translateX(10px)'},{opacity:1,transform:'none'}],320);
});
