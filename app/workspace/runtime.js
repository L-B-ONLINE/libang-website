export function mountWorkspace(root) {
  const lifecycle = new AbortController();
  const listen = (element, type, handler) => element.addEventListener(type, handler, { signal: lifecycle.signal });
  const scene = root.querySelector(".workspace-scene");
  const menu = root.querySelector(".workspace-menu");
  const menuToggle = menu.querySelector("summary");
  const windows = new Map([...scene.querySelectorAll("[data-app]")].map((element) => [element.dataset.app, element]));
  const stacked = window.matchMedia("(max-width: 850px)");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let layer = windows.size;
  let drag;

  function activate(element, { reveal = false } = {}) {
    if (!element) return;
    const changed = element.hidden || !element.classList.contains("is-active") ||
      (stacked.matches && reveal && !element.classList.contains("is-front"));
    element.hidden = false;
    for (const panel of windows.values()) panel.classList.toggle("is-active", panel === element);
    element.style.zIndex = String(++layer);
    if (stacked.matches && reveal) {
      for (const panel of windows.values()) panel.classList.toggle("is-front", panel === element);
      if (changed) scene.scrollIntoView({ block: "start", behavior: reducedMotion.matches ? "instant" : "smooth" });
    }
    if (changed && !reducedMotion.matches) {
      element.animate([{ opacity: 0.85, scale: 0.985 }, { opacity: 1, scale: 1 }], {
        duration: 210, easing: "cubic-bezier(.2,.8,.2,1)",
      });
    }
    if (reveal) element.querySelector("[data-focus]").focus({ preventScroll: true });
  }

  function open(id) {
    menu.open = false;
    activate(windows.get(id), { reveal: true });
  }

  function move(element, x, y) {
    const left = element.offsetLeft - Number(element.dataset.x || 0);
    const top = element.offsetTop - Number(element.dataset.y || 0);
    const bound = (value, min, max) => Math.max(min, Math.min(value, max));
    element.dataset.x = String(bound(x, -left, scene.clientWidth - left - element.offsetWidth));
    element.dataset.y = String(bound(y, -top, scene.clientHeight - top - element.offsetHeight));
    element.style.setProperty("--x", `${element.dataset.x}px`);
    element.style.setProperty("--y", `${element.dataset.y}px`);
  }

  listen(window, "pointerup", () => { drag = undefined; });
  listen(window, "pointercancel", () => { drag = undefined; });

  for (const element of windows.values()) {
    const titlebar = element.querySelector(".window-titlebar");
    listen(element, "pointerdown", () => {
      if (!stacked.matches) activate(element);
    });
    listen(element, "focusin", () => {
      if (!stacked.matches && !element.classList.contains("is-active")) activate(element);
    });
    listen(titlebar, "pointerdown", (event) => {
      if (stacked.matches || event.button !== 0 || element.classList.contains("is-expanded") || event.target.closest("[data-action]")) return;
      drag = { pointer: event.pointerId, clientX: event.clientX, clientY: event.clientY, x: Number(element.dataset.x || 0), y: Number(element.dataset.y || 0) };
    });
    listen(titlebar, "pointermove", (event) => {
      if (drag?.pointer !== event.pointerId || stacked.matches) return;
      const dx = event.clientX - drag.clientX;
      const dy = event.clientY - drag.clientY;
      if (!titlebar.hasPointerCapture(event.pointerId)) {
        if (Math.hypot(dx, dy) < 5) return;
        titlebar.setPointerCapture(event.pointerId);
      }
      move(element, drag.x + dx, drag.y + dy);
    });
    listen(titlebar, "keydown", (event) => {
      if (stacked.matches || !event.target.matches("[data-focus]") || element.classList.contains("is-expanded")) return;
      const delta = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }[event.key];
      if (!delta) return;
      event.preventDefault();
      move(element, Number(element.dataset.x || 0) + delta[0], Number(element.dataset.y || 0) + delta[1]);
    });
  }

  listen(root, "click", (event) => {
    const trigger = event.target.closest("[data-open]");
    if (trigger) { open(trigger.dataset.open); return; }
    if (event.target.closest("[data-reset]")) {
      for (const element of windows.values()) {
        element.hidden = false;
        element.classList.remove("is-active", "is-expanded", "is-front");
        element.removeAttribute("style");
        element.removeAttribute("data-x");
        element.removeAttribute("data-y");
        element.querySelector("[data-action=maximize]").setAttribute("aria-pressed", "false");
      }
      layer = windows.size;
      menu.open = false;
      menuToggle.focus();
      return;
    }
    const element = event.target.closest("[data-app]");
    if (!element) return;
    const action = event.target.closest("[data-action]");
    if (action?.dataset.action === "maximize") {
      activate(element, { reveal: stacked.matches });
      action.setAttribute("aria-pressed", String(element.classList.toggle("is-expanded")));
    } else if (action) {
      if (action.dataset.action === "close") {
        element.classList.remove("is-expanded");
        element.querySelector("[data-action=maximize]").setAttribute("aria-pressed", "false");
      }
      element.hidden = true;
      menuToggle.focus();
    } else if (event.target.closest("[data-focus]") || (stacked.matches && !event.target.closest("button, a, input, label"))) {
      activate(element, { reveal: true });
    }
  });

  listen(root, "workspace:open", (event) => open(event.detail));
  listen(document, "pointerdown", (event) => {
    if (!menu.contains(event.target)) menu.open = false;
  });
  listen(document, "keydown", (event) => {
    if (event.key === "Escape" && menu.open) {
      menu.open = false;
      menuToggle.focus();
    }
  });
  let width = scene.clientWidth;
  const observer = new ResizeObserver(() => {
    if (width === scene.clientWidth) return;
    width = scene.clientWidth;
    if (stacked.matches) return;
    for (const element of windows.values()) {
      if (!element.hidden && !element.classList.contains("is-expanded")) {
        move(element, Number(element.dataset.x || 0), Number(element.dataset.y || 0));
      }
    }
  });
  observer.observe(scene);
  root.dataset.workspaceReady = "true";
  return () => {
    observer.disconnect();
    delete root.dataset.workspaceReady;
    lifecycle.abort();
  };
}
