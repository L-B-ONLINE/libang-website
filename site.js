const ko = document.documentElement.lang === 'ko';

// Copy the server address
for (const button of document.querySelectorAll('[data-copy]')) {
  const label = button.querySelector('span');
  const original = label.textContent;
  let timer;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(button.dataset.copy);
      label.textContent = ko ? '복사했어요' : 'Copied';
    } catch {
      label.textContent = ko ? '복사하지 못했어요' : "Couldn't copy";
    }
    clearTimeout(timer);
    timer = setTimeout(() => { label.textContent = original; }, 1800);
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
