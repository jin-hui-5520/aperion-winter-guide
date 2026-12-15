(() => {
  "use strict";

  const TOTAL = 16;
  const src = (n) => `/pages/${String(n).padStart(2, "0")}.webp`;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const T = (ms) => (reduce ? Math.round(ms * 0.35) : ms);
  const wait = (ms) => new Promise((r) => setTimeout(r, T(ms)));
  const $ = (id) => document.getElementById(id);

  const intro = $("intro");
  const envelope = $("envelope");
  const letter = $("letter");
  const openBtn = $("openBtn");
  const viewer = $("viewer");
  const stage = $("stage");
  const sheets = $("sheets");
  const prevBtn = $("prevBtn");
  const nextBtn = $("nextBtn");
  const curNum = $("curNum");
  const totNum = $("totNum");
  const bar = $("progressBar");
  const zoom = $("zoom");
  const zoomImg = $("zoomImg");
  const zoomScroll = $("zoomScroll");

  let state = "closed"; // closed → opening → viewing
  let cur = 1;
  let running = [];

  totNum.textContent = String(TOTAL).padStart(2, "0");

  // warm the cache for the first few pages while the envelope is still sealed
  const preload = (n) => { if (n >= 1 && n <= TOTAL) { const i = new Image(); i.src = src(n); } };
  [2, 3].forEach(preload);

  /* ───────── opening sequence ───────── */

  async function openEnvelope() {
    if (state !== "closed") return;
    state = "opening";

    intro.classList.add("opening", "seal-off");
    await wait(420);
    intro.classList.add("flap-open");
    await wait(480);                 // flap passes vertical → tuck it behind the letter
    intro.classList.add("flap-behind");
    await wait(420);
    intro.classList.add("letter-out");
    await wait(1450);
    await toViewer();
    state = "viewing";
  }

  async function toViewer() {
    const from = letter.getBoundingClientRect();
    const env = envelope.getBoundingClientRect();

    viewer.classList.add("show");
    viewer.setAttribute("aria-hidden", "false");
    cur = 1;
    sheets.replaceChildren(makeSheet(1));
    updateUI();

    const sheet = sheets.firstElementChild;
    const to = stage.getBoundingClientRect();
    const s = from.width / to.width;
    const dx = from.left - to.left;
    const dy = from.top - to.top;
    // portion of the letter still tucked inside the envelope pocket
    const tucked = Math.max(0, from.bottom - Math.max(env.top, from.top));
    const hiddenPct = Math.min(100, (tucked / from.height) * 100);

    letter.style.visibility = "hidden";
    intro.classList.add("leaving");

    const a = sheet.animate(
      [
        { transformOrigin: "0 0", transform: `translate(${dx}px, ${dy}px) scale(${s})`, clipPath: `inset(-120px -120px ${hiddenPct}% -120px)` },
        { transformOrigin: "0 0", transform: "none", clipPath: "inset(-120px -120px -120px -120px)" },
      ],
      { duration: T(1150), easing: "cubic-bezier(.65,0,.35,1)" }
    );
    await a.finished.catch(() => {});

    intro.classList.add("gone");
    viewer.classList.add("ready");
    [2, 3, 4].forEach(preload);
  }

  /* ───────── page navigation ───────── */

  function makeSheet(n) {
    const d = document.createElement("div");
    d.className = "sheet";
    const img = new Image();
    img.src = src(n);
    img.alt = `${n}페이지`;
    img.draggable = false;
    img.decoding = "async";
    d.append(img);
    return d;
  }

  function settle() {
    running.forEach((r) => { r.anims.forEach((a) => a.cancel()); r.done(); });
    running = [];
  }

  function go(n) {
    if (state !== "viewing" || n < 1 || n > TOTAL || n === cur) return;
    settle();

    const top = sheets.lastElementChild;
    const fresh = makeSheet(n);
    const forward = n > cur;
    const easing = "cubic-bezier(.55,0,.22,1)";
    const dur = T(640);
    const off = "translate3d(-58%, -3%, 0) rotate(-6deg)";
    let anims;

    if (forward) {
      sheets.insertBefore(fresh, top);
      anims = [
        top.animate([{ transform: "none", opacity: 1 }, { transform: off, opacity: 0 }], { duration: dur, easing, fill: "forwards" }),
        fresh.animate([{ transform: "translate(4px,4px)" }, { transform: "none" }], { duration: dur, easing }),
      ];
    } else {
      sheets.append(fresh);
      anims = [
        fresh.animate([{ transform: off, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: dur, easing }),
      ];
    }

    const job = { anims, done: () => { if (top.isConnected) top.remove(); } };
    running.push(job);
    anims[0].finished.then(() => {
      if (running.includes(job)) { job.done(); running = running.filter((r) => r !== job); }
    }).catch(() => {});

    cur = n;
    updateUI();
    preload(n + 1); preload(n + 2); preload(n - 1);
  }

  function updateUI() {
    curNum.textContent = String(cur).padStart(2, "0");
    bar.style.transform = `scaleX(${cur / TOTAL})`;
    prevBtn.disabled = cur === 1;
    nextBtn.disabled = cur === TOTAL;
    viewer.classList.toggle("last-1", cur === TOTAL - 1);
    viewer.classList.toggle("last", cur === TOTAL);
    sheets.setAttribute("aria-label", `${TOTAL}페이지 중 ${cur}페이지`);
  }

  /* ───────── zoom ───────── */

  function openZoom() {
    if (state !== "viewing") return;
    zoomImg.src = src(cur);
    zoomImg.alt = `${cur}페이지 확대`;
    zoomScroll.scrollTop = 0;
    zoom.classList.add("show");
    zoom.setAttribute("aria-hidden", "false");
  }
  function closeZoom() {
    zoom.classList.remove("show");
    zoom.setAttribute("aria-hidden", "true");
  }

  /* ───────── back into the envelope ───────── */

  function replay() {
    if (state !== "viewing") return;
    settle();
    closeZoom();
    viewer.classList.remove("show", "ready");
    viewer.setAttribute("aria-hidden", "true");

    intro.style.transition = "none";
    intro.querySelectorAll("*").forEach((el) => (el.style.transition = "none"));
    intro.className = "intro gone";
    letter.style.visibility = "";
    void intro.offsetHeight;
    intro.querySelectorAll("*").forEach((el) => (el.style.transition = ""));
    intro.style.transition = "";

    setTimeout(() => {
      intro.classList.remove("gone");
      sheets.replaceChildren();
      state = "closed";
    }, 380);
  }

  /* ───────── input ───────── */

  envelope.addEventListener("click", openEnvelope);
  openBtn.addEventListener("click", openEnvelope);
  prevBtn.addEventListener("click", () => go(cur - 1));
  nextBtn.addEventListener("click", () => go(cur + 1));
  $("replayBtn").addEventListener("click", replay);
  $("zoomClose").addEventListener("click", closeZoom);
  zoomScroll.addEventListener("click", closeZoom);

  document.addEventListener("keydown", (e) => {
    if (zoom.classList.contains("show")) {
      if (e.key === "Escape") closeZoom();
      return;
    }
    if (state === "closed" && (e.key === "Enter" || e.key === " ") && document.activeElement === document.body) {
      e.preventDefault();
      openEnvelope();
      return;
    }
    if (state !== "viewing") return;
    if (["ArrowRight", "PageDown"].includes(e.key) || (e.key === " " && !e.shiftKey)) { e.preventDefault(); go(cur + 1); }
    else if (["ArrowLeft", "PageUp"].includes(e.key) || (e.key === " " && e.shiftKey)) { e.preventDefault(); go(cur - 1); }
    else if (e.key === "Home") go(1);
    else if (e.key === "End") go(TOTAL);
  });

  // swipe to turn, tap to zoom
  const pointers = new Map();
  let start = null;
  sheets.addEventListener("pointerdown", (e) => {
    pointers.set(e.pointerId, true);
    start = pointers.size === 1 ? { x: e.clientX, y: e.clientY, multi: false } : start && { ...start, multi: true };
  });
  const end = (e) => {
    pointers.delete(e.pointerId);
    if (!start || pointers.size > 0) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    const multi = start.multi;
    start = null;
    if (multi || e.type === "pointercancel") return;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) go(cur + (dx < 0 ? 1 : -1));
    else if (Math.abs(dx) < 8 && Math.abs(dy) < 8) openZoom();
  };
  sheets.addEventListener("pointerup", end);
  sheets.addEventListener("pointercancel", end);
})();
