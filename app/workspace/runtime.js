const STORAGE_KEY = "lb-online.workspace.v1";
const DESKTOP = {
  width: 1440,
  height: 900,
  maxScale: 1.12,
  windows: {
    identity: [84, 164, 605, 380, 2],
    projects: [578, 96, 800, 445, 1],
    activity: [525, 488, 610, 345, 3],
    terminal: [48, 594, 565, 260, 4],
    information: [1082, 610, 320, 228, 5],
  },
};
const TABLET = {
  width: 768,
  height: 1024,
  maxScale: 1.18,
  windows: {
    identity: [24, 116, 407, 302, 2],
    projects: [421, 72, 323, 382, 1],
    activity: [195, 477, 549, 254, 3],
    terminal: [24, 724, 400, 245, 4],
    information: [469, 758, 275, 209, 2],
  },
};
const MOBILE = {
  width: 390,
  height: 1050,
  maxScale: 1.7,
  windows: {
    identity: [14, 130, 342, 330, 2],
    projects: [38, 80, 338, 410, 1],
    activity: [30, 460, 344, 300, 3],
    terminal: [12, 665, 344, 250, 4],
    information: [90, 835, 284, 230, 5],
  },
};
const PROJECTS = {
  ecore: {
    title: "eCore",
    description: "Eclipse용 Minecraft Java 서버 코어입니다.",
    url: "https://github.com/L-B-ONLINE/eCore",
  },
  lokawar: {
    title: "LokaWar",
    description: "Minecraft 서버 LokaWar의 코어 플러그인입니다.",
    url: "https://github.com/L-B-ONLINE/LokaWar",
  },
  website: {
    title: "L.B ONLINE 웹사이트",
    description: "L.B ONLINE의 서버 정보, 가이드와 포럼을 제공하는 웹사이트입니다.",
    url: "https://github.com/L-B-ONLINE/libang-website",
  },
};

/** Owns the local window layer for the life of the homepage. */
export function mountWorkspace(root) {
  const lifecycle = new AbortController();
  const listen = (element, type, handler) => {
    element.addEventListener(type, handler, { signal: lifecycle.signal });
  };
  const workspace = root.querySelector("#desktop");
  const systemBar = root.querySelector(".system-bar");
  const appWindows = Object.fromEntries(
    [...workspace.querySelectorAll("[data-app]")].map((element) => [element.dataset.app, element]),
  );
  const appButtons = Array.from(root.querySelectorAll(".app-nav [data-open]"));
  const appIds = Object.keys(appWindows);
  const empty = root.querySelector("#empty-workspace");
  const compact = matchMedia("(max-width: 680px)");
  const tablet = matchMedia("(max-width: 1039px)");

  function initialState() {
    const windows = Object.fromEntries(appIds.map((id) => [id, {
      status: "open",
      layer: DESKTOP.windows[id][4],
      maximized: false,
      offsets: {},
    }]));
    return { active: "information", mobileApp: "identity", windows };
  }

  function restoreState() {
    const result = initialState();
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (!saved || typeof saved !== "object") return result;
      if (appIds.includes(saved.active)) result.active = saved.active;
      if (appIds.includes(saved.mobileApp)) result.mobileApp = saved.mobileApp;
      for (const id of appIds) {
        const record = saved.windows?.[id];
        if (!record) continue;
        const target = result.windows[id];
        if (["open", "minimized", "closed"].includes(record.status)) target.status = record.status;
        if (Number.isInteger(record.layer) && record.layer >= 1 && record.layer < 100000) {
          target.layer = record.layer;
        }
        target.maximized = record.maximized === true;
        for (const view of ["desktop", "tablet", "mobile"]) {
          const value = record.offsets?.[view];
          if (Number.isFinite(value?.x) && Number.isFinite(value?.y)) {
            target.offsets[view] = { x: value.x, y: value.y };
          }
        }
      }
    } catch {
      // Storage may be unavailable or contain an obsolete layout.
    }
    return result;
  }

  let state = restoreState();
  let drag = null;
  let resizeFrame = 0;
  const resizeTimers = new Map();

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // All window controls still work for the current visit.
    }
  }

  function clamp(value, minimum, maximum) {
    return Math.min(Math.max(value, minimum), maximum);
  }

  function scene() {
    const width = workspace.clientWidth;
    const barHeight = systemBar.offsetHeight;

    const mode = compact.matches ? "mobile" : tablet.matches ? "tablet" : "desktop";
    const layout = compact.matches ? MOBILE : tablet.matches ? TABLET : DESKTOP;
    const scale = Math.min(width / layout.width, layout.maxScale);
    const offset = (width - layout.width * scale) / 2;
    const height = Math.max(
      Math.round(layout.height * scale - barHeight),
      window.innerHeight - barHeight,
    );
    return { width, height, scale, offset, barHeight, mode, layout };
  }

  function defaultBounds(id, view) {
    const [x, y, width, height] = view.layout.windows[id];
    return {
      x: Math.round(x * view.scale + view.offset),
      y: Math.round(y * view.scale - view.barHeight),
      width: Math.round(width * view.scale),
      height: Math.round(height * view.scale),
    };
  }

  function bounds(id, view) {
    if (state.windows[id].maximized) {
      return { x: 12, y: 12, width: view.width - 24, height: view.height - 24 };
    }
    const normal = defaultBounds(id, view);
    const offset = state.windows[id].offsets[view.mode] || { x: 0, y: 0 };
    return {
      ...normal,
      x: clamp(normal.x + offset.x, 0, Math.max(0, view.width - normal.width)),
      y: clamp(normal.y + offset.y, 0, Math.max(0, view.height - normal.height)),
    };
  }

  function position(id, view) {
    const element = appWindows[id];
    const geometry = bounds(id, view);
    element.style.left = `${geometry.x}px`;
    element.style.top = `${geometry.y}px`;
    element.style.width = `${geometry.width}px`;
    element.style.height = `${geometry.height}px`;
    element.style.zIndex = state.windows[id].layer;
  }

  function frontOpenWindow() {
    return appIds.filter((id) => state.windows[id].status === "open")
      .sort((a, b) => state.windows[b].layer - state.windows[a].layer)[0] || null;
  }

  function normalizeActive() {
    const top = frontOpenWindow();
    if (state.windows[state.active]?.status !== "open") state.active = top;
    if (state.windows[state.mobileApp]?.status !== "open") state.mobileApp = top;
  }

  function render() {
    normalizeActive();
    const view = scene();
    workspace.style.minHeight = `${view.height}px`;
    const active = state.active;
    for (const [id, element] of Object.entries(appWindows)) {
      const record = state.windows[id];
      const visible = record.status === "open";
      element.hidden = !visible;
      element.classList.toggle("is-active", visible && id === active);
      element.classList.toggle("is-maximized", record.maximized);
      const titlebar = element.querySelector(".window-titlebar");
      titlebar.tabIndex = 0;
      const windowLabel = `${element.dataset.label} 창`;
      titlebar.setAttribute("aria-label", `${windowLabel}, 방향키로 이동`);
      const maximize = element.querySelector('[data-window-action="maximize"]');
      maximize.setAttribute("aria-label", record.maximized ? "창 크기 복원" : "최대화");
      maximize.title = record.maximized ? "창 크기 복원" : "최대화";
      maximize.firstElementChild.textContent = record.maximized ? "↙" : "↗";
      position(id, view);
    }
    for (const button of appButtons) {
      const id = button.dataset.open;
      button.setAttribute("aria-pressed", String(active === id));
      button.dataset.state = state.windows[id].status;
    }
    empty.hidden = active !== null;
  }

  function setActive(id) {
    if (state.active === id && frontOpenWindow() === id) return false;
    state.active = id;
    const highest = Math.max(...appIds.map((name) => state.windows[name].layer));
    if (highest >= 10000) {
      const ordered = [...appIds].sort((left, right) => state.windows[left].layer - state.windows[right].layer);
      ordered.forEach((name, index) => { state.windows[name].layer = index + 1; });
    }
    state.windows[id].layer = Math.max(...appIds.map((name) => state.windows[name].layer)) + 1;
    return true;
  }

  function bringToFront(id) {
    if (!setActive(id)) return;
    render();
    saveState();
  }

  function openApp(id, focusWindow) {
    if (!appIds.includes(id)) return;
    const record = state.windows[id];
    record.status = "open";
    setActive(id);
    render();
    saveState();
    if (focusWindow) appWindows[id].focus({ preventScroll: true });
  }

  function hideApp(id, status) {
    state.windows[id].status = status;
    if (status === "closed") state.windows[id].maximized = false;
    render();
    saveState();
    root.querySelector(".workspace-menu summary").focus();
  }

  function toggleMaximize(id) {
    setActive(id);
    const element = appWindows[id];
    clearTimeout(resizeTimers.get(id));
    element.classList.add("is-resizing");
    state.windows[id].maximized = !state.windows[id].maximized;
    render();
    saveState();
    resizeTimers.set(id, setTimeout(() => {
      element.classList.remove("is-resizing");
      resizeTimers.delete(id);
    }, 200));
  }

  function moveWindow(id, x, y, view) {
    const normal = defaultBounds(id, view);
    state.windows[id].offsets[view.mode] = {
      x: clamp(Math.round(x), 0, Math.max(0, view.width - normal.width)) - normal.x,
      y: clamp(Math.round(y), 0, Math.max(0, view.height - normal.height)) - normal.y,
    };
    position(id, view);
  }

  function finishDrag(titlebar, pointerId) {
    if (!drag || drag.pointer !== pointerId) return;
    appWindows[drag.id].classList.remove("is-dragging");
    drag = null;
    if (titlebar.hasPointerCapture(pointerId)) titlebar.releasePointerCapture(pointerId);
    saveState();
  }

  for (const [id, element] of Object.entries(appWindows)) {
    const titlebar = element.querySelector(".window-titlebar");

    listen(element, "pointerdown", () => bringToFront(id));
    listen(element, "focusin", () => bringToFront(id));
    listen(titlebar, "pointerdown", (event) => {
      if (drag || event.button !== 0 || event.target.closest("button") || state.windows[id].maximized) return;
      const current = bounds(id, scene());
      drag = { id, pointer: event.pointerId, x: event.clientX, y: event.clientY, left: current.x, top: current.y };
      titlebar.setPointerCapture(event.pointerId);
      element.classList.add("is-dragging");
    });
    listen(titlebar, "pointermove", (event) => {
      if (!drag || drag.pointer !== event.pointerId) return;
      moveWindow(id, drag.left + event.clientX - drag.x, drag.top + event.clientY - drag.y, scene());
    });
    for (const eventName of ["pointerup", "pointercancel", "lostpointercapture"]) {
      listen(titlebar, eventName, (event) => finishDrag(titlebar, event.pointerId));
    }
    listen(titlebar, "dblclick", (event) => {
      if (!event.target.closest("button")) toggleMaximize(id);
    });
    listen(titlebar, "keydown", (event) => {
      if (event.target !== titlebar || state.windows[id].maximized) return;
      const direction = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
      if (!direction) return;
      event.preventDefault();
      const view = scene();
      const current = bounds(id, view);
      const step = event.shiftKey ? 24 : 8;
      moveWindow(id, current.x + direction[0] * step, current.y + direction[1] * step, view);
      saveState();
    });
    listen(titlebar, "click", (event) => {
      const action = event.target.closest("[data-window-action]")?.dataset.windowAction;
      if (action === "maximize") toggleMaximize(id);
      if (action === "minimize") hideApp(id, "minimized");
      if (action === "close") hideApp(id, "closed");
    });
  }

  const appMenu = root.querySelector(".workspace-menu");
  listen(document, "pointerdown", (event) => {
    if (!appMenu.contains(event.target)) appMenu.open = false;
  });
  listen(document, "keydown", (event) => {
    if (event.key === "Escape" && appMenu.open) {
      appMenu.open = false;
      appMenu.querySelector("summary").focus();
    }
  });
  for (const button of root.querySelectorAll("button[data-open]")) {
    button.setAttribute("aria-controls", `window-${button.dataset.open}`);
    listen(button, "click", () => {
      openApp(button.dataset.open, true);
      appMenu.open = false;
    });
  }

  listen(root.querySelector("#reset-layout"), "click", () => {
    state = initialState();
    saveState();
    render();
  });

  listen(window, "resize", () => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(render);
  });

  const folderButtons = Array.from(root.querySelectorAll("[data-filter]"));
  const projectButtons = Array.from(root.querySelectorAll("[data-project]"));
  const projectBreadcrumb = root.querySelector("#project-breadcrumb");
  const projectName = root.querySelector("#project-name");
  const projectDescription = root.querySelector("#project-description");
  const projectSource = root.querySelector("#project-source");

  function selectProject(id) {
    const project = PROJECTS[id];
    projectName.textContent = project.title;
    projectDescription.textContent = project.description;
    projectSource.href = project.url;
    for (const button of projectButtons) {
      button.setAttribute("aria-pressed", String(button.dataset.project === id));
    }
  }

  for (const button of projectButtons) {
    listen(button, "click", () => selectProject(button.dataset.project));
  }
  for (const button of folderButtons) {
    listen(button, "click", () => {
      const category = button.dataset.filter;
      const visible = projectButtons.filter((item) => {
        const row = item.closest("li");
        const show = category === "all" || row.dataset.kind === category;
        row.hidden = !show;
        return show;
      });
      for (const filter of folderButtons) {
        filter.setAttribute("aria-pressed", String(filter === button));
      }
      projectBreadcrumb.textContent = `/ ${button.textContent.trim()}`;
      if (!visible.some((item) => item.getAttribute("aria-pressed") === "true")) {
        selectProject(visible[0].dataset.project);
      }
    });
  }

  const terminal = root.querySelector("#terminal-form");
  const commandInput = root.querySelector("#terminal-command");
  const output = root.querySelector("#terminal-output");
  const commands = {
    help: [
      "help — 명령어 목록",
      "about — L.B ONLINE 소개",
      "projects — 프로젝트 창 열기",
      "links — 커뮤니티 링크 창 열기",
      "clear — 출력 지우기",
    ],
    about: ["L.B ONLINE은 마인크래프트 서버를 운영하는 리뱅 그룹입니다."],
    projects: ["프로젝트 창을 열었습니다."],
    links: ["커뮤니티 링크 창을 열었습니다."],
  };

  function writeLine(content, className = "") {
    const line = document.createElement("p");
    line.className = className;
    line.textContent = content;
    output.append(line);
  }

  listen(terminal, "submit", (event) => {
    event.preventDefault();
    const value = commandInput.value.trim();
    if (!value) return;
    const command = value.toLowerCase();
    commandInput.value = "";
    if (command === "clear") {
      output.replaceChildren();
    } else {
      writeLine(`› ${value}`, "entered-command");
      const lines = Object.hasOwn(commands, command)
        ? commands[command]
        : ["알 수 없는 명령어입니다. help를 입력해 보세요."];
      for (const line of lines) writeLine(line);
      while (output.childElementCount > 120) output.firstElementChild.remove();
    }
    output.scrollTop = output.scrollHeight;
    const app = { projects: "projects", links: "information" }[command];
    if (typeof app === "string") openApp(app, true);
    else commandInput.focus();
  });


  root.classList.add("js-ready");
  render();

  return () => {
    lifecycle.abort();
    cancelAnimationFrame(resizeFrame);
    for (const timer of resizeTimers.values()) clearTimeout(timer);
  };
}
