// Copy the server address
for (const button of document.querySelectorAll('[data-copy]')) {
  const label = button.querySelector('span');
  const original = label.textContent;
  let timer;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(button.dataset.copy);
      label.textContent = 'Copied';
    } catch {
      label.textContent = "Couldn't copy";
    }
    clearTimeout(timer);
    timer = setTimeout(() => { label.textContent = original; }, 1800);
  });
}

// Drag the papers around (mouse and pen only, so phones still scroll)
if (matchMedia('(pointer: fine)').matches) {
  for (const note of document.querySelectorAll('[data-mouse-only]')) note.hidden = false;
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
    addEventListener('pointermove', (ev) => {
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
