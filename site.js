let flipping = false;

// Copy the server address
const COPY = {
  en: ['Copy address', 'Copied', "Couldn't copy"],
  ko: ['주소 복사', '복사했어요', '복사하지 못했어요'],
};
const copyText = (i) => COPY[document.documentElement.lang][i];
for (const button of document.querySelectorAll('[data-copy]')) {
  let timer;
  const say = (i) => { button.querySelector('span').textContent = copyText(i); };
  button.addEventListener('click', async () => {
    if (flipping) return;
    try {
      await navigator.clipboard.writeText(button.dataset.copy);
      say(1);
    } catch {
      say(2);
    }
    clearTimeout(timer);
    timer = setTimeout(() => { if (!flipping) say(0); }, 1800);
  });
}

// Drag the papers around (mouse and pen only, so phones still scroll)
if (matchMedia('(pointer: fine)').matches) {
  for (const note of document.querySelectorAll('[data-mouse-only]')) note.hidden = false;
}
// The first time a paper moves, its tape peels off and falls down the screen
function dropTape(paper) {
  const holder = paper.querySelector('.tapes');
  if (!holder) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  [...holder.children].forEach((tape, i) => {
    if (calm) return;
    const box = tape.getBoundingClientRect();
    const turn = Number(paper.dataset.tilt) + Number(tape.style.transform.match(/-?[\d.]+/)[0]);
    const spin = i % 2 ? -1 : 1;
    const loose = tape.cloneNode();
    Object.assign(loose.style, {
      position: 'fixed', right: 'auto', zIndex: 99999, pointerEvents: 'none',
      left: `${box.x + box.width / 2 - tape.offsetWidth / 2}px`,
      top: `${box.y + box.height / 2 - tape.offsetHeight / 2}px`,
    });
    document.body.append(loose);
    const fall = innerHeight - box.y + 80;
    loose.animate([
      { transform: `rotate(${turn}deg)`, easing: 'ease-out' },
      { transform: `translate(${spin * 8}px, -10px) rotate(${turn + spin * 22}deg)`, offset: 0.18, easing: 'cubic-bezier(0.5, 0, 0.9, 0.7)' },
      { transform: `translate(${spin * 46}px, ${fall}px) rotate(${turn + spin * 150}deg)` },
    ], { duration: 1000 + i * 180, fill: 'forwards' }).onfinish = () => loose.remove();
  });
  holder.remove();
}

let front = 1;
for (const paper of document.querySelectorAll('.loose')) {
  let x = 0, y = 0;
  paper.addEventListener('dragstart', (e) => e.preventDefault());
  paper.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch' || e.button !== 0 || e.target.closest('a, button')) return;
    e.preventDefault();
    const startX = e.clientX - x, startY = e.clientY - y;
    paper.style.zIndex = ++front;
    const stop = new AbortController();
    const { signal } = stop;
    const from = [e.clientX, e.clientY];
    addEventListener('pointermove', (ev) => {
      if (Math.hypot(ev.clientX - from[0], ev.clientY - from[1]) > 4) dropTape(paper);
      x = ev.clientX - startX;
      y = ev.clientY - startY;
      paper.style.transform = `translate(${x}px, ${y}px) rotate(${paper.dataset.tilt}deg)`;
    }, { signal });
    addEventListener('pointerup', () => stop.abort(), { signal });
    addEventListener('pointercancel', () => stop.abort(), { signal });
  });
}

// Top bar: slides in once the big logo has scrolled away
const bar = document.getElementById('bar');
const logo = document.getElementById('logo');
if (bar && logo) {
  new IntersectionObserver(([entry]) => {
    const show = !entry.isIntersecting && entry.boundingClientRect.top < 0;
    bar.style.transform = show ? 'translateY(0)' : 'translateY(-100%)';
    bar.style.visibility = show ? 'visible' : 'hidden';
  }).observe(logo);
}

// Language switch: every letter flips over into the other language, in place.
// Both pages share one layout, so the two are walked side by side. If anything
// goes wrong, or the visitor prefers less motion, the link just opens the page.
const OUT = 170, IN = 260, SPREAD = 200;
const EDGE = 'perspective(500px) rotateX(90deg)', BACK = 'perspective(500px) rotateX(-90deg)', FLAT = 'perspective(500px) rotateX(0deg)';
const pause = (ms) => new Promise((done) => setTimeout(done, ms));
const pages = new Map();
let here = location.pathname;

// Fetch the other page, and lay it out unseen once so its fonts are ready
function getPage(url) {
  if (!pages.has(url)) {
    const job = (async () => {
      const res = await fetch(url);
      if (!res.ok) throw new Error(res.status);
      const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
      for (const script of doc.querySelectorAll('script')) script.remove();
      const ghost = document.createElement('div');
      ghost.inert = true;
      ghost.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:0;overflow:hidden;visibility:hidden;pointer-events:none';
      ghost.innerHTML = doc.body.innerHTML;
      for (const el of ghost.querySelectorAll('[id]')) el.removeAttribute('id');
      document.body.append(ghost);
      ghost.getBoundingClientRect();
      await Promise.race([document.fonts.ready, pause(1500)]);
      ghost.remove();
      return { doc, url: res.url };
    })();
    pages.set(url, job);
    job.catch(() => pages.delete(url));
  }
  return pages.get(url);
}

const hasText = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim());
const kids = (el) => [...el.children].filter((c) => !c.matches('.tapes, script'));

function copyAttributes(from, to) {
  const keep = to.matches('.loose, #bar') ? ['hidden', 'style'] : ['hidden'];
  for (const { name, value } of from.attributes) {
    if (!keep.includes(name) && to.getAttribute(name) !== value) to.setAttribute(name, value);
  }
}

// Collect what differs: whole pieces of text or lettering, and plain attributes
function compare(a, b, units, shells) {
  if (a.outerHTML === b.outerHTML) return;
  if (a.matches('[data-shuffle], [data-eclipse]')) return;
  if (a.matches('a[data-lang]')) { shells.push([b, a]); return; }
  if (a.matches('svg')) { units.push({ el: a, to: b, art: true }); return; }
  const as = kids(a), bs = kids(b);
  if (hasText(a) || hasText(b) || as.length !== bs.length) {
    units.push({ el: a, to: b });
    return;
  }
  shells.push([b, a]);
  as.forEach((child, i) => compare(child, bs[i], units, shells));
}

// Wrap every letter (or word, in long text) so each can turn on its own
function split({ el, art }, words) {
  if (art) {
    const letters = [];
    const layered = el.querySelector('[fill="#cdb084"]');
    for (const shape of [...el.children]) {
      if (!layered || shape.getAttribute('fill') === '#cdb084' || !letters.length) {
        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        g.style.transformBox = 'fill-box';
        g.style.transformOrigin = 'center';
        shape.before(g);
        letters.push(g);
      }
      letters.at(-1).append(shape);
    }
    return { letters, join: () => letters.forEach((g) => g.replaceWith(...g.childNodes)) };
  }
  const letters = [], runs = [];
  const span = (block) => {
    const s = document.createElement('span');
    s.style.textDecoration = 'inherit';
    if (block) s.style.display = 'inline-block';
    return s;
  };
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const texts = [];
  while (walker.nextNode()) if (walker.currentNode.data.trim()) texts.push(walker.currentNode);
  for (const text of texts) {
    const run = span(false);
    for (const part of text.data.split(/(\s+)/)) {
      if (!part) continue;
      if (!part.trim()) { run.append(part); continue; }
      const word = span(true);
      if (words || part.length > 24) {
        word.textContent = part;
        letters.push(word);
      } else {
        word.style.whiteSpace = 'nowrap';
        for (const ch of part) {
          const letter = span(true);
          letter.textContent = ch;
          word.append(letter);
          letters.push(letter);
        }
      }
      run.append(word);
    }
    text.replaceWith(run);
    runs.push([run, text]);
  }
  return { letters, join: () => runs.forEach(([run, text]) => run.replaceWith(text)) };
}

function turn(letters, art, from, to, duration, easing) {
  const step = letters.length > 1 ? Math.min(28, SPREAD / (letters.length - 1)) : 0;
  const pose = (t) => (art ? { EDGE: 'scaleY(0)', BACK: 'scaleY(0)', FLAT: 'scaleY(1)' }[t] : { EDGE, BACK, FLAT }[t]);
  letters.forEach((letter, i) => {
    letter.animate([{ transform: pose(from) }, { transform: pose(to) }],
      { duration, delay: i * step, easing, fill: 'both' });
  });
  return pause((letters.length - 1) * step + duration);
}

function put({ el, to }) {
  const fresh = document.importNode(to, true);
  for (const img of fresh.querySelectorAll('img')) {
    const old = [...el.querySelectorAll('img')].find((o) => o.getAttribute('src') === img.getAttribute('src'));
    if (old) img.replaceWith(old);
  }
  copyAttributes(to, el);
  el.replaceChildren(...fresh.childNodes);
}

async function flipUnit(unit, wait, words) {
  const { el, art } = unit;
  await pause(wait);
  const old = split(unit, words);
  await turn(old.letters, art, 'FLAT', 'EDGE', OUT, 'ease-in');
  const before = getComputedStyle(el).height;
  put(unit);
  const now = split(unit, words);
  const after = getComputedStyle(el).height;
  if (before !== after && before !== 'auto' && after !== 'auto') {
    el.animate([{ height: before }, { height: after }], { duration: IN, easing: 'ease-out' });
  }
  await turn(now.letters, art, 'BACK', 'FLAT', IN, 'cubic-bezier(0.3, 1.5, 0.6, 1)');
  now.join();
}

// The language icon: 가 and A trade places as if they were riding a carousel.
// Going to Korean, 가 swings past in front while A goes round the back; going
// to English they carry on round the same way, so 가 is the one behind.
const LETTERS = {
  ko: { middle: [23.5, 20], en: [23.5, 20, 1], ko: [45.5, 47.5, 0.86] },
  en: { middle: [45.5, 44.5], en: [45.5, 44.5, 1], ko: [17, 16, 0.86] },
};
async function swapLetters(link, lang) {
  const from = lang === 'ko' ? 'en' : 'ko', time = 450;
  const front = link.querySelector(`[data-letter="${lang}"]`), back = link.querySelector(`[data-letter="${from}"]`);
  front.before(back);
  for (const g of [front, back]) {
    const { middle: [mx, my], [from]: a, [lang]: b } = LETTERS[g.dataset.letter];
    const near = g === front ? 1 : -1;
    const place = (x, y, s) => `translate(${x}px, ${y}px) scale(${s}) translate(${-mx}px, ${-my}px)`;
    const frames = [];
    for (let i = 0; i <= 30; i++) {
      const turn = (i / 30) * (i / 30) * (3 - 2 * (i / 30)) * Math.PI;
      const along = (1 - Math.cos(turn)) / 2, depth = Math.sin(turn) * near;
      const at = (n) => a[n] + (b[n] - a[n]) * along;
      frames.push({ transform: place(at(0) - depth * 5, at(1) + depth * 5, at(2) + depth * 0.24) });
    }
    if (lang === 'ko') g.setAttribute('transform', `translate(${b[0]} ${b[1]}) scale(${b[2]}) translate(${-mx} ${-my})`);
    else g.removeAttribute('transform');
    g.animate(frames, { duration: time });
  }
  await pause(time);
}

async function flipTo(url, push) {
  flipping = true;
  const root = document.documentElement;
  const next = root.lang === 'ko' ? 'en' : 'ko';
  const icons = [...document.querySelectorAll('a[data-lang]')].map((link) => swapLetters(link, next));
  try {
    const { doc, url: landed } = await getPage(url);
    const units = [], shells = [];
    compare(document.body, doc.body, units, shells);
    const seen = units.filter(({ el }) => {
      const box = el.getBoundingClientRect();
      return box.width && box.bottom > 0 && box.top < innerHeight;
    });
    const wordy = seen.reduce((n, { el }) => n + el.textContent.length, 0) > 450;

    // Anything off screen changes straight away, without moving what is on it
    root.style.overflowAnchor = 'none';
    const anchor = seen.find(({ el }) => !el.closest('#bar'))?.el;
    const top = anchor?.getBoundingClientRect().top;
    root.lang = doc.documentElement.lang;
    document.title = doc.title;
    if (push) history.pushState(null, '', landed);
    here = location.pathname;
    for (const [from, to] of shells) copyAttributes(from, to);
    for (const unit of units) if (!seen.includes(unit)) put(unit);
    if (anchor) scrollBy({ top: anchor.getBoundingClientRect().top - top, behavior: 'instant' });

    await Promise.all([...icons, ...seen.map((unit) => {
      const box = unit.el.getBoundingClientRect();
      const wait = 180 * Math.max(0, box.left) / innerWidth + 260 * Math.max(0, box.top) / innerHeight;
      return flipUnit(unit, wait, wordy && unit.el.textContent.length > 40);
    })]);
  } catch {
    location.href = url;
    return;
  }
  root.style.overflowAnchor = '';
  flipping = false;
  if (location.pathname !== here) flipTo(location.href, false);
}

const calm = matchMedia('(prefers-reduced-motion: reduce)');
for (const link of document.querySelectorAll('a[data-lang]')) {
  for (const type of ['pointerenter', 'pointerdown', 'focus']) {
    link.addEventListener(type, () => { if (!calm.matches && !flipping) getPage(link.href).catch(() => {}); });
  }
  link.addEventListener('click', (e) => {
    if (calm.matches || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (flipping) return;
    flipTo(link.href, true);
  });
}
addEventListener('popstate', () => {
  if (location.pathname === here || flipping) return;
  if (calm.matches) location.reload();
  else flipTo(location.href, false);
});

// ReAbility: the hand of cards shuffles itself every few seconds. The front
// card is pulled out, slipped in at the back, and the next one comes forward.
for (const hand of document.querySelectorAll('[data-shuffle]')) {
  const PLACES = {
    left: { card: [-52, 8, -21], mark: [-20, -34, 0.62] },
    right: { card: [54, 10, 19], mark: [20, -34, 0.62] },
    front: { card: [0, -10, -2], mark: [0, 0, 1] },
  };
  const cardAt = ([x, y, turn]) => `translate(${x}px, ${y}px) translate(150px, 150px) rotate(${turn}deg) translate(-150px, -150px)`;
  const markAt = ([x, y, size]) => `translate(${x + 150 * (1 - size)}px, ${y + 150 * (1 - size)}px) scale(${size})`;
  let [left, right, top] = hand.querySelectorAll('[data-card]');
  let seen = false;
  new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; }).observe(hand);

  const move = (card, from, to, via) => {
    const time = { duration: 900, easing: via ? 'linear' : 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'both' };
    const frames = [{ transform: cardAt(PLACES[from].card), easing: 'cubic-bezier(0.3, 0, 0.3, 1)' }, { transform: cardAt(PLACES[to].card) }];
    if (via) frames.splice(1, 0, { transform: cardAt(via), offset: 0.45, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' });
    const mark = card.querySelector('[data-mark]');
    for (const [el, steps] of [[card, frames], [mark, [{ transform: markAt(PLACES[from].mark) }, { transform: markAt(PLACES[to].mark) }]]]) {
      for (const old of el.getAnimations()) old.cancel();
      el.animate(steps, time);
    }
  };
  setInterval(() => {
    if (!seen || document.hidden || flipping || calm.matches) return;
    move(top, 'front', 'right', [104, -26, 27]);
    move(right, 'right', 'left');
    move(left, 'left', 'front');
    [left, right, top] = [right, top, left];
    setTimeout(() => { hand.prepend(right, left); }, 400);
  }, 3200);
}

// Eclipse: the moon crosses the sun as you scroll. Halfway there it sits dead
// centre, the sun is a thin ring, and the rays stretch out.
for (const sky of document.querySelectorAll('[data-eclipse]')) {
  const moon = sky.querySelector('[data-moon]'), rays = sky.querySelector('[data-rays]');
  rays.style.transformOrigin = '150px 150px';
  let shown = null, frame = 0;
  const wanted = () => {
    const box = sky.getBoundingClientRect();
    const middle = box.top + box.height / 2;
    const start = Math.min(middle + scrollY, innerHeight * 0.8), end = Math.min(150, start - 170);
    return Math.min(1, Math.max(0, (start - middle) / (start - end)));
  };
  const draw = () => {
    frame = 0;
    if (calm.matches) { moon.style.transform = rays.style.transform = ''; shown = null; return; }
    const goal = wanted();
    if (shown === null) shown = 0.3;
    shown += (goal - shown) * 0.16;
    if (Math.abs(goal - shown) < 0.001) shown = goal;
    // -1 is just arriving, 0 is dead centre, 1 is leaving
    const along = (shown - 0.5) * 2;
    moon.style.transform = `translate(${-16 - along * 64}px, ${8 + along * 34}px)`;
    const total = Math.max(0, 1 - Math.abs(along) * 1.7);
    rays.style.transform = `rotate(${along * 14}deg) scale(${1 + total * total * 0.16})`;
    if (shown !== goal) frame = requestAnimationFrame(draw);
  };
  const wake = () => { if (!frame) frame = requestAnimationFrame(draw); };
  addEventListener('scroll', wake, { passive: true });
  addEventListener('resize', wake);
  calm.addEventListener('change', wake);
  wake();
}

// Snow: little cut-paper flakes that fall in front of the page and never catch clicks
{
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:99999;pointer-events:none';
  const pen = canvas.getContext('2d');
  const between = (a, b) => a + Math.random() * (b - a);
  let wide = 0, tall = 0, flakes = [], frame = 0, last = 0;

  const makeFlake = (y) => {
    const size = between(2.5, 6.5);
    const corners = size > 4.5 ? 6 : 5;
    const shape = new Path2D();
    for (let i = 0; i < corners; i++) {
      const turn = (i / corners) * Math.PI * 2 + between(-0.2, 0.2);
      const reach = size * between(0.75, 1.1);
      shape.lineTo(Math.cos(turn) * reach, Math.sin(turn) * reach);
    }
    shape.closePath();
    return {
      shape, y, x: between(0, wide), speed: 14 + size * between(5, 8),
      sway: between(6, 20), pace: between(0.4, 1), phase: between(0, 6.3),
      turn: between(0, 6.3), spin: between(-0.8, 0.8),
    };
  };
  const fit = () => {
    const sharp = Math.min(devicePixelRatio || 1, 2);
    const before = wide;
    wide = innerWidth;
    tall = innerHeight;
    canvas.width = wide * sharp;
    canvas.height = tall * sharp;
    pen.setTransform(sharp, 0, 0, sharp, 0, 0);
    const count = Math.round(Math.min(80, Math.max(26, (wide * tall) / 17000)));
    if (before) for (const f of flakes) f.x *= wide / before;
    while (flakes.length < count) flakes.push(makeFlake(between(-10, tall)));
    flakes.length = count;
  };
  const draw = (now) => {
    const step = Math.min((now - last) / 1000, 0.05);
    last = now;
    pen.clearRect(0, 0, wide, tall);
    flakes.forEach((f, i) => {
      f.y += f.speed * step;
      f.phase += f.pace * step;
      f.turn += f.spin * step;
      if (f.y > tall + 12) f = flakes[i] = makeFlake(-12);
      const x = f.x + Math.sin(f.phase) * f.sway;
      for (const [off, color] of [[1.5, 'rgba(74, 44, 26, 0.28)'], [0, '#fffdf8']]) {
        pen.save();
        pen.translate(x + off, f.y + off * 1.3);
        pen.rotate(f.turn);
        pen.fillStyle = color;
        pen.fill(f.shape);
        pen.restore();
      }
    });
    frame = requestAnimationFrame(draw);
  };
  const toggle = () => {
    cancelAnimationFrame(frame);
    if (still.matches) { canvas.remove(); return; }
    document.documentElement.append(canvas);
    fit();
    last = performance.now();
    frame = requestAnimationFrame(draw);
  };
  addEventListener('resize', () => { if (!still.matches) fit(); });
  still.addEventListener('change', toggle);
  toggle();
}

// Back to top: a scrap of paper in the corner that shows up once you scroll down
{
  const root = document.documentElement;
  const style = document.createElement('style');
  style.textContent = `
#to-top{position:fixed;right:calc(18px + env(safe-area-inset-right));bottom:calc(18px + env(safe-area-inset-bottom));z-index:99998;width:56px;height:56px;padding:0;border:0;background:none;cursor:pointer;opacity:0;visibility:hidden;transform:translateY(20px) rotate(9deg);transition:opacity .25s,transform .3s cubic-bezier(.3,1.5,.6,1),visibility 0s .3s}
#to-top.on{opacity:1;visibility:visible;transform:rotate(-3deg);transition-delay:0s}
#to-top.on:hover{transform:translateY(-4px) rotate(2deg)}
#to-top:focus-visible{outline:3px solid #8a4b20;outline-offset:3px}
#to-top svg{display:block;width:100%;height:100%;overflow:visible}
@media (prefers-reduced-motion:reduce){#to-top{transition:none}}
@media (max-width:1400px){div:has(> a[href="https://web.libang.online"]){margin-right:60px}}
@media print{#to-top{display:none}}`;
  document.head.append(style);
  const button = document.createElement('button');
  button.id = 'to-top';
  button.type = 'button';
  button.innerHTML = `<svg viewBox="0 0 56 56" aria-hidden="true">
<path fill="rgba(74,44,26,.3)" d="M6 7 31 5 55 9 54 33 56 55 28 57 5 54 7 30Z"/>
<path fill="#fbf4e4" d="M3 3 28 1 52 5 51 29 53 51 25 53 2 50 4 26Z"/>
<path fill="#4a2c1a" d="M8 8 28 6 47 9 46 29 48 46 26 48 7 45 9 26Z"/>
<path fill="#fbf4e4" d="M27 13 40 27 35 31 30.5 26.5 31 41 24.5 41.5 24 27 19 32 14 27.5Z"/></svg>`;
  const name = () => {
    const text = root.lang === 'ko' ? '맨 위로' : 'Back to top';
    button.title = text;
    button.setAttribute('aria-label', text);
  };
  name();
  new MutationObserver(name).observe(root, { attributes: true, attributeFilter: ['lang'] });
  button.addEventListener('click', () => {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    scrollTo({ top: 0, behavior: still ? 'instant' : 'smooth' });
  });
  const check = () => button.classList.toggle('on', scrollY > innerHeight * 0.6);
  addEventListener('scroll', check, { passive: true });
  addEventListener('resize', check);
  root.append(button);
  check();
}
