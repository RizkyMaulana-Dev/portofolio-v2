/**
 * Swarm: tiles drift idly (a few periodically swell and rise); hovering one
 * lifts its neighbours and sinks the rest. Transform-only so it composes with
 * the CSS `translate` reveal and framer-motion, and stays on the compositor.
 *
 * Plain DOM so the same module drives the React section and the Astro archive.
 * Disabled for reduced motion and coarse pointers.
 */

type Item = {
  el: HTMLElement;
  cx: number;
  cy: number;
  row: number;
  col: number;
  radius: number;
  seed: number;
  x: number;
  y: number;
  s: number;
  r: number;
  vx: number;
  vy: number;
  vs: number;
  vr: number;
};

const rand = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// Warp field: the hovered tile swells, its eight immediate grid neighbours
// pinch inward, and every other tile swells a touch less than the hovered one,
// so the wall reads like space bending around the pointer.
const HOVER_GROW = 0.14;
const HOVER_LIFT = 16;
const NEIGHBOR_SHRINK = 0.14;
const NEIGHBOR_SINK = 10;
const NEIGHBOR_PULL = 7;
const REST_GROW = 0.08;
const REST_LIFT = 6;

export function createSwarm(root: HTMLElement): () => void {
  const els = Array.from(root.querySelectorAll<HTMLElement>("[data-swarm-item]"));
  if (els.length === 0) return () => {};

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (reduce || !fine) return () => {};

  const items: Item[] = els.map((el, i) => ({
    el,
    cx: 0,
    cy: 0,
    row: -1,
    col: -1,
    radius: 140,
    seed: rand(i + 1),
    x: 0,
    y: 0,
    s: 1,
    r: 0,
    vx: 0,
    vy: 0,
    vs: 0,
    vr: 0,
  }));

  let hovered = -1;

  // Layout position from offsetLeft/offsetTop, which ignore the transforms we
  // write every frame. Rows and columns are then inferred from the distinct
  // centre lines, so the field works for any grid shape (4-up or 6-up).
  const measure = () => {
    const visible = items.filter((it) => it.el.offsetParent !== null);
    for (const it of items) {
      it.cx = it.el.offsetLeft + it.el.offsetWidth / 2;
      it.cy = it.el.offsetTop + it.el.offsetHeight / 2;
      it.radius = Math.max(it.el.offsetWidth, it.el.offsetHeight) * 1.45;
    }
    const xs = [...new Set(visible.map((it) => Math.round(it.cx)))].sort((a, b) => a - b);
    const ys = [...new Set(visible.map((it) => Math.round(it.cy)))].sort((a, b) => a - b);
    for (const it of items) {
      it.col = xs.indexOf(Math.round(it.cx));
      it.row = ys.indexOf(Math.round(it.cy));
    }
  };

  const onMove = (event: PointerEvent) => {
    const el = (event.target as Element | null)?.closest<HTMLElement>("[data-swarm-item]");
    const next = el ? els.indexOf(el) : -1;
    if (next === hovered) return;
    hovered = next;
    for (let i = 0; i < items.length; i++) {
      items[i].el.style.zIndex = i === hovered ? "3" : "";
    }
  };
  const onLeave = () => {
    if (hovered === -1) return;
    hovered = -1;
    for (const it of items) it.el.style.zIndex = "";
  };

  for (const it of items) {
    it.el.style.willChange = "transform";
    if (!it.el.style.position) it.el.style.position = "relative";
  }

  root.addEventListener("pointermove", onMove, { passive: true });
  root.addEventListener("pointerleave", onLeave);

  const ro = new ResizeObserver(measure);
  ro.observe(root);
  measure();

  let raf = 0;
  let prev = 0;

  const frame = (now: number) => {
    if (prev === 0) prev = now;
    const dt = Math.min((now - prev) / 1000, 0.033);
    prev = now;
    const t = now / 1000;

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const seed = it.seed;

      // Idle drift, damped while something is hovered.
      const idle = hovered === -1 ? 1 : 0.3;
      let tx =
        (Math.sin(t * 0.52 + seed * 6.283) * 4.5 + Math.sin(t * 0.21 + seed * 23.0) * 3) * idle;
      let ty = Math.cos(t * 0.44 + seed * 6.283) * 4 * idle;
      let ts = 1;
      let tr = Math.sin(t * 0.36 + seed * 6.283) * 0.7 * idle;

      // A minority of tiles swell big and rise on a slow, staggered cycle.
      if (seed < 0.42) {
        const p = 0.5 - 0.5 * Math.cos(t * 0.5 + seed * 41.0);
        const e = p * p;
        ts += 0.14 * e * (hovered === -1 ? 1 : 0.4);
        ty -= 24 * e * (hovered === -1 ? 1 : 0.2);
      }

      if (hovered !== -1) {
        const h = items[hovered];
        const dr = Math.abs(it.row - h.row);
        const dc = Math.abs(it.col - h.col);
        const placed = it.row >= 0 && it.col >= 0 && h.row >= 0 && h.col >= 0;

        if (i === hovered) {
          ty -= HOVER_LIFT;
          ts += HOVER_GROW;
          tx *= 0.2;
        } else if (placed && dr <= 1 && dc <= 1) {
          // The eight immediate neighbours: pinch in toward the hovered tile.
          ts -= NEIGHBOR_SHRINK;
          ty += NEIGHBOR_SINK * (dr === 0 ? 1 : 0.55);
          tx += Math.sign(h.col - it.col) * NEIGHBOR_PULL;
        } else {
          // The rest of the wall still swells, just a little less.
          ts += REST_GROW;
          ty -= REST_LIFT;
        }
      }

      // Springs: snappy, slightly underdamped for a satisfying pop.
      it.vx += ((tx - it.x) * 220 - it.vx * 26) * dt;
      it.vy += ((ty - it.y) * 220 - it.vy * 26) * dt;
      it.vs += ((ts - it.s) * 320 - it.vs * 24) * dt;
      it.vr += ((tr - it.r) * 160 - it.vr * 26) * dt;
      it.x += it.vx * dt;
      it.y += it.vy * dt;
      it.s = Math.max(0.2, it.s + it.vs * dt);
      it.r += it.vr * dt;

      it.el.style.transform =
        `translate3d(${it.x.toFixed(2)}px,${it.y.toFixed(2)}px,0) ` +
        `scale(${it.s.toFixed(3)}) rotate(${it.r.toFixed(2)}deg)`;
    }

    raf = requestAnimationFrame(frame);
  };

  // Only animate while the grid is on screen.
  let running = false;
  const start = () => {
    if (running) return;
    running = true;
    prev = 0;
    raf = requestAnimationFrame(frame);
  };
  const stop = () => {
    if (!running) return;
    running = false;
    cancelAnimationFrame(raf);
    prev = 0;
  };

  const io = new IntersectionObserver(
    (entries) => (entries[0]?.isIntersecting ? start() : stop()),
    { threshold: 0 },
  );
  io.observe(root);

  return () => {
    stop();
    io.disconnect();
    ro.disconnect();
    root.removeEventListener("pointermove", onMove);
    root.removeEventListener("pointerleave", onLeave);
    for (const it of items) {
      it.el.style.transform = "";
      it.el.style.willChange = "";
      it.el.style.zIndex = "";
    }
  };
}