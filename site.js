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

// Skkaemok nickname demo
const nick = document.getElementById('nick');
if (nick) {
  const tag = document.getElementById('tag');
  const text = document.getElementById('tag-text');
  const buttons = [...document.querySelectorAll('[data-look]')];
  const gradient = text.style.cssText;
  const styles = { Gradient: gradient, Aqua: 'color: #55ffff', White: 'color: #ffffff', Hidden: '' };
  let look = 'Gradient';
  const show = (next) => {
    look = next;
    tag.hidden = look === 'Hidden';
    text.style.cssText = styles[look];
    for (const b of buttons) {
      const on = b.dataset.look === look;
      b.setAttribute('aria-pressed', on);
      b.style.background = on ? '#3a2314' : '#fbf4e4';
      b.style.color = on ? '#fbf4e4' : '#3a2314';
    }
  };
  nick.addEventListener('input', () => {
    text.textContent = nick.value.trim() ? nick.value : 'Steve';
    if (look === 'Hidden') show('Gradient');
  });
  for (const b of buttons) b.addEventListener('click', () => show(b.dataset.look));
}
