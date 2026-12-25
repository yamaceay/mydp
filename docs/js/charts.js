// A small SVG plotting helper: scales, axes, crosshair, tooltip, table view.
const NS = "http://www.w3.org/2000/svg";
export const $ = (id) => document.getElementById(id);

export function el(parent, name, attrs = {}, text) {
  const e = document.createElementNS(NS, name);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (text != null) e.textContent = text;
  parent.append(e);
  return e;
}
export const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);

function ticksFor(a, b, count) {
  const raw = (b - a) / count, p = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * p).find((s) => s >= raw * 0.999);
  const out = [];
  for (let i = Math.ceil(a / step - 1e-9); i * step <= b + step * 1e-9; i++) out.push(+(i * step).toPrecision(12));
  return out;
}

const tip = $("tip");
export function showTip(px, py, title, rows) {
  tip.replaceChildren();
  const h = document.createElement("div");
  h.textContent = title;
  tip.append(h);
  for (const [color, value, name] of rows) {
    const r = document.createElement("p"), k = document.createElement("i"), b = document.createElement("b");
    k.style.background = color; b.textContent = value;
    r.append(k, b, " " + name);
    tip.append(r);
  }
  tip.hidden = false;
  const { width: w, height } = tip.getBoundingClientRect();
  tip.style.left = Math.max(8, px + 14 + w > innerWidth - 8 ? px - w - 14 : px + 14) + "px";
  tip.style.top = Math.max(8, py - height - 12) + "px";
}
export const hideTip = () => { tip.hidden = true; };
addEventListener("scroll", hideTip, { passive: true });

/** Give a mark its own tooltip on hover and keyboard focus. */
export function markTip(node, label, title, rows) {
  node.setAttribute("tabindex", "0");
  node.setAttribute("role", "img");
  node.setAttribute("aria-label", label);
  node.classList.add("mark");
  node.onpointermove = (e) => showTip(e.clientX, e.clientY, title, rows);
  node.onpointerleave = node.onblur = hideTip;
  node.onfocus = () => { const r = node.getBoundingClientRect(); showTip(r.left + r.width / 2, r.top, title, rows); };
}

export function frame(host, o) {
  const m = { t: o.ylabel ? 30 : 14, r: 22, b: o.xlabel ? 46 : 28, l: 52, ...o.m };
  const w = host.clientWidth, h = o.h ?? 280;
  host.replaceChildren();
  const svg = el(host, "svg", { width: w, height: h, viewBox: `0 0 ${w} ${h}`, role: "group", "aria-label": o.label || "" });
  const iw = w - m.l - m.r, ih = h - m.t - m.b;
  const sc = (d, log, size, flip) => {
    const f = log ? Math.log10 : (v) => v, a = f(d[0]), b = f(d[1]);
    return (v) => { const t = (f(v) - a) / (b - a); return flip ? m.t + ih * (1 - t) : m.l + size * t; };
  };
  const X = sc(o.x, o.logx, iw), Y = sc(o.y, o.logy, ih, true);
  const fmtX = o.fmtX || String, fmtY = o.fmtY || String;
  if (o.yaxis !== false)
    for (const t of o.yticks || ticksFor(...o.y, 4)) {
      el(svg, "line", { x1: m.l, x2: w - m.r, y1: Y(t), y2: Y(t), class: "grid" });
      el(svg, "text", { x: m.l - 8, y: Y(t) + 4, "text-anchor": "end", class: "tick" }, fmtY(t));
    }
  if (o.xaxis !== false)
    for (const t of o.xticks || ticksFor(...o.x, w < 480 ? 4 : 8))
      el(svg, "text", { x: X(t), y: h - m.b + 19, "text-anchor": "middle", class: "tick" }, fmtX(t));
  if (o.xlabel) el(svg, "text", { x: m.l + iw / 2, y: h - 6, "text-anchor": "middle", class: "axis" }, o.xlabel);
  if (o.ylabel) el(svg, "text", { x: 0, y: 14, class: "axis" }, o.ylabel);
  const base = o.base ?? (o.logy ? o.y[0] : Math.max(o.y[0], 0));
  if (o.baseline !== false) el(svg, "line", { x1: m.l, x2: w - m.r, y1: Y(base), y2: Y(base), class: "base" });
  const path = (pts) => pts.map(([x, y], i) => `${i ? "L" : "M"}${X(x).toFixed(1)},${Y(y).toFixed(1)}`).join("");
  return {
    svg, X, Y, w, h, m, iw, ih,
    line: (pts, color, a = {}) => el(svg, "path", { d: path(pts), class: "line", stroke: color, ...a }),
    area: (pts, color, opacity = 0.14, low) => {
      const back = low || pts.map(([x]) => [x, base]);
      return el(svg, "path", { d: path(pts) + path([...back].reverse()).replace("M", "L") + "Z", fill: color, "fill-opacity": opacity });
    },
    ref: (y, text) => {
      el(svg, "line", { x1: m.l, x2: w - m.r, y1: Y(y), y2: Y(y), class: "ref" });
      el(svg, "text", { x: w - m.r, y: Y(y) - 7, "text-anchor": "end", class: "lab" }, text);
    },
    dot: (x, y, color) => el(svg, "circle", { cx: X(x), cy: Y(y), r: 5, fill: color, class: "dot" }),
    text: (px, py, s, anchor = "start", cls = "lab") => el(svg, "text", { x: px, y: py, "text-anchor": anchor, class: cls }, s),
    /** column from the zero line, rounded at the data end only */
    bar: (x, y, bw, color, a = {}) => {
      const x0 = x - bw / 2, y0 = Y(base), y1 = Y(y), H = Math.abs(y1 - y0), s = y1 < y0 ? -1 : 1, r = Math.min(4, bw / 2, H);
      return el(svg, "path", { d: `M${x0},${y0}v${s * (H - r)}q0,${s * r} ${r},${s * r}h${bw - 2 * r}q${r},0 ${r},${-s * r}v${-s * (H - r)}Z`, fill: color, ...a });
    },
    /** at(x) returns { title, rows: [[color, value, name, y?]] } */
    cross(at, snap = (v) => v) {
      const g = el(svg, "g", { visibility: "hidden" });
      const hit = el(svg, "rect", { x: m.l, y: m.t, width: iw, height: ih, fill: "transparent", tabindex: 0, role: "img", class: "hit",
        "aria-label": (o.label || "Chart") + ". Use the left and right arrow keys to read values; the table below lists them." });
      const inv = (px) => {
        const t = Math.min(1, Math.max(0, (px - m.l) / iw));
        return o.logx ? 10 ** (Math.log10(o.x[0]) + t * Math.log10(o.x[1] / o.x[0])) : o.x[0] + t * (o.x[1] - o.x[0]);
      };
      let pos = m.l + iw / 2;
      const show = (px, cy) => {
        pos = Math.min(w - m.r, Math.max(m.l, px));
        const v = snap(inv(pos)), d = at(v), box = svg.getBoundingClientRect();
        g.replaceChildren();
        g.setAttribute("visibility", "visible");
        el(g, "line", { x1: X(v), x2: X(v), y1: m.t, y2: m.t + ih, class: "cross" });
        for (const [c, , , y] of d.rows) if (y != null && y >= o.y[0] && y <= o.y[1]) el(g, "circle", { cx: X(v), cy: Y(y), r: 5, fill: c, class: "dot" });
        showTip(box.left + X(v), cy ?? box.top + m.t + 40, d.title, d.rows);
      };
      const off = () => { g.setAttribute("visibility", "hidden"); hideTip(); };
      hit.onpointermove = hit.onpointerdown = (e) => show(e.clientX - svg.getBoundingClientRect().left, e.clientY);
      hit.onpointerleave = hit.onblur = off;
      hit.onfocus = () => { if (hit.matches(":focus-visible")) show(pos); };
      hit.onkeydown = (e) => {
        const s = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
        if (s) { e.preventDefault(); show(pos + (s * iw) / 40); }
      };
    },
  };
}

/** The same numbers as text, in a fold under the figure. */
export function table(host, head, rows) {
  let d = host.parentElement.querySelector(":scope > details.data");
  if (!d) {
    d = document.createElement("details");
    d.className = "data";
    d.innerHTML = "<summary>Show the numbers</summary><div class='scroll'><table><thead></thead><tbody></tbody></table></div>";
    host.parentElement.append(d);
  }
  const row = (cells, tag) => {
    const tr = document.createElement("tr");
    for (const c of cells) { const x = document.createElement(tag); x.textContent = c; tr.append(x); }
    return tr;
  };
  d.querySelector("thead").replaceChildren(row(head, "th"));
  d.querySelector("tbody").replaceChildren(...rows.map((r) => row(r, "td")));
}

/** Draw now, when any listed control changes, and when the width changes. */
export function mount(id, controls, draw) {
  const host = $(id);
  let width = 0;
  const run = () => draw(host);
  for (const c of controls) for (const n of document.querySelectorAll(c)) n.addEventListener("input", run);
  new ResizeObserver(() => { if (host.clientWidth !== width) { width = host.clientWidth; run(); } }).observe(host);
  return run;
}
/** Read a range input and write its formatted value beside it. */
export function val(id, fmt = (v) => v.toFixed(1)) {
  const v = +$(id).value, s = fmt(v);
  $(id + "-o").textContent = s;
  $(id).setAttribute("aria-valuetext", s);
  return v;
}
