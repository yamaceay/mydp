// One block per figure, in page order.
import * as dp from "./dp.js";
import { $, el, frame, markTip, mount, range, table, val } from "./charts.js";

const C = { with: "var(--with)", without: "var(--without)", noisy: "var(--noisy)", no: "var(--no)", ink: "var(--ink)", breach: "var(--breach)" };
const pct = (v, d = 0) => (v * 100).toFixed(d) + "%";
const minus = (s) => String(s).replace("-", "−");
const kilo = (v) => minus((v < 0 ? "-$" : "$") + Math.abs(Math.round(v)) + "K");
const noAxis = { xaxis: false, yaxis: false };

/** Rows of HTML bars: [name, share 0..1, printed value, color class] */
function bars(host, rows) {
  host.className = "rows";
  host.replaceChildren(...rows.flatMap(([name, share, text, cls]) => {
    const n = document.createElement("span"), t = document.createElement("div");
    const b = document.createElement("span"), v = document.createElement("span");
    n.textContent = name; v.textContent = text;
    t.className = "track " + cls;
    b.style.width = `calc((100% - 4em) * ${Math.min(1, Math.max(0, share))})`;
    t.append(b, v);
    return [n, t];
  }));
}

{ // Hero: the two worlds
  mount("hero", ["#h-eps"], (host) => {
    const eps = val("h-eps"), b = 1 / eps, narrow = innerWidth < 600;
    const f = frame(host, { label: "Possible answers with and without you", h: narrow ? 280 : 380, x: narrow ? [92, 107] : [87, 112], y: [0, 0.5 / b * 1.12], ...noAxis, xaxis: true, m: { l: 0, r: 0, t: 26, b: 48 }, xlabel: "Published count",
      xticks: narrow ? [95, 100, 105] : [90, 95, 100, 105, 110] });
    const at = (mu) => [...range(...(narrow ? [92, 107] : [87, 112]), 500), 99, 100].sort((p, q) => p - q).map((x) => [x, dp.laplacePdf(x, mu, b)]);
    const p = at(99), q = at(100);
    f.area(p, C.without, 0.3); f.area(q, C.with, 0.3);
    f.line(p, C.without); f.line(q, C.with);
    const y = f.Y(0.5 / b) + 5;
    f.text(f.X(99) - 14, y, "Without you: 99", "end"); f.text(f.X(100) + 14, y, "With you: 100");
    f.cross((x) => { const a = dp.laplacePdf(x, 100, b), c = dp.laplacePdf(x, 99, b);
      return { title: "Answer near " + x.toFixed(1), rows: [[C.with, a.toFixed(3), "density with you", a], [C.without, c.toFixed(3), "density without you", c]] }; });
    $("h-read").textContent = `No answer is more than ${Math.exp(eps).toFixed(2)} times as likely in one world as in the other.`;
  });
}

{ // Differencing attack, thousands of dollars
  const pay = [72, 58, 91, 64, 83, 55, 76, 68], dana = 83, total = pay.reduce((a, b) => a + b);
  const random = dp.rng(5);
  let noise = [0, 0];
  const redraw = () => { noise = [dp.laplaceSample(random, 100), dp.laplaceSample(random, 100)]; };
  redraw();
  const run = mount("why-plot", ["#w-noise"], (host) => {
    const on = $("w-noise").checked;
    $("w-again").disabled = !on;
    const a = total + (on ? noise[0] : 0), b = total - dana + (on ? noise[1] : 0);
    const rows = [["Total for everyone", a, C.with], ["Total without Dana", b, C.without], ["Difference: Dana's salary?", a - b, C.noisy]];
    const lo = Math.min(0, ...rows.map((r) => r[1])), hi = Math.max(600, ...rows.map((r) => r[1]));
    const f = frame(host, { label: "Differencing attack", h: 212, x: [lo, hi * 1.02], y: [0, 1], ...noAxis, baseline: false, m: { l: lo < 0 ? 64 : 2, r: 64, t: 0, b: 0 } });
    rows.forEach(([name, v, c], i) => {
      const y = 24 + i * 70, x0 = f.X(0), x1 = f.X(v);
      el(f.svg, "text", { x: 0, y: y - 8, class: "lab" }, name);
      const r = el(f.svg, "rect", { x: Math.min(x0, x1), y, width: Math.max(1, Math.abs(x1 - x0)), height: 24, rx: 4, fill: c });
      markTip(r, `${name}: ${kilo(v)}`, name, [[c, kilo(v), on ? "with noise" : "exact"]]);
      f.text(v < 0 ? x1 - 8 : x1 + 8, y + 17, kilo(v), v < 0 ? "end" : "start");
    });
    if (lo < 0) for (const i of [0, 1, 2]) el(f.svg, "line", { x1: f.X(0), x2: f.X(0), y1: 20 + i * 70, y2: 52 + i * 70, class: "base" });
    table(host, ["Question", "Answer"], rows.map(([n, v]) => [n, kilo(v)]));
  });
  $("w-again").onclick = () => { redraw(); run(); };
}

{ // Neighboring datasets
  const N = 24;
  let gone = 9;
  const icon = "<svg viewBox='0 0 24 26' aria-hidden='true'><circle cx='12' cy='7' r='5.5' fill='currentColor'/><path d='M1.5 26a10.5 11.5 0 0 1 21 0z' fill='currentColor'/></svg>";
  const draw = () => {
    for (const [id, second] of [["n-a", false], ["n-b", true]])
      [...$(id).children].forEach((p, i) => {
        p.classList.toggle("gone", second && i === gone);
        if (!second) p.setAttribute("aria-pressed", i === gone);
      });
  };
  for (let i = 0; i < N; i++) {
    const b = document.createElement("button"), d = document.createElement("div");
    b.className = d.className = "person"; b.innerHTML = d.innerHTML = icon;
    b.setAttribute("aria-label", `Remove person ${i + 1}`);
    b.onclick = () => { gone = i; draw(); };
    $("n-a").append(b); $("n-b").append(d);
  }
  $("n-ca").textContent = `Count: ${N}`; $("n-cb").textContent = `Count: ${N - 1}`;
  draw();
}

{ // Randomized response
  const N = 400, COLS = 20, random = dp.rng(11);
  const truth = Array.from({ length: N }, (_, i) => i < N * 0.3);
  for (let i = N - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [truth[i], truth[j]] = [truth[j], truth[i]]; }
  let u = [];
  const flip = () => { u = truth.map(() => [random(), random()]); };
  flip();
  const dots = (host, on) => {
    const w = host.clientWidth, s = w / COLS;
    host.replaceChildren();
    const n = on.filter(Boolean).length;
    const svg = el(host, "svg", { width: w, height: w, viewBox: `0 0 ${w} ${w}`, role: "img", "aria-label": `${n} of ${N} people are yes` });
    on.forEach((v, i) => el(svg, "circle", { cx: ((i % COLS) + 0.5) * s, cy: (Math.floor(i / COLS) + 0.5) * s, r: s * 0.38, fill: v ? C.with : C.no }));
  };
  const run = mount("c-truth", ["#c-t"], (host) => {
    const t = val("c-t", (v) => pct(v));
    const said = truth.map((v, i) => (u[i][0] < t ? v : u[i][1] < 0.5));
    dots(host, truth); dots($("c-said"), said);
    const rate = said.filter(Boolean).length / N, est = dp.rrEstimate(rate, t), a = dp.rrYes(true, t), b = dp.rrYes(false, t);
    bars($("c-bars"), [["True rate", 0.3, "30%", "with"], ["Reported rate", rate, pct(rate), "no"], ["Corrected estimate", est, minus(pct(est)), "noisy"]]);
    bars($("c-ratio"), [["If the truth is yes", a, pct(a, 1), "with"], ["If the truth is no", b, pct(b, 1), "without"]]);
    $("c-read").textContent = `A “yes” is ${(a / b).toFixed(1)} times as likely from someone whose true answer is yes. That ratio is e to the power ε, so ε = ${dp.rrEpsilon(t).toFixed(2)}.`;
  });
  $("c-again").onclick = () => { flip(); run(); };
}

{ // Epsilon and privacy loss
  const D = [94, 105], xs = [...range(...D, 440)];
  const both = () => {
    const eps = val("e-eps"), x = val("e-x"), b = 1 / eps;
    return { eps, x, b, p: (v) => dp.laplacePdf(v, 100, b), q: (v) => dp.laplacePdf(v, 99, b), loss: (v) => Math.log(dp.laplacePdf(v, 100, b) / dp.laplacePdf(v, 99, b)) };
  };
  const mark = (f, x) => el(f.svg, "line", { x1: f.X(x), x2: f.X(x), y1: f.m.t, y2: f.m.t + f.ih, class: "cross" });
  mount("e-dens", ["#e-eps", "#e-x"], (host) => {
    const { eps, x, b, p, q, loss } = both();
    const f = frame(host, { label: "Density of answers in both worlds", h: 230, x: D, y: [0, 0.55 / b], ylabel: "Likelihood (density)", fmtY: (v) => +v.toFixed(3) });
    f.area(xs.map((v) => [v, q(v)]), C.without); f.area(xs.map((v) => [v, p(v)]), C.with);
    f.line(xs.map((v) => [v, q(v)]), C.without); f.line(xs.map((v) => [v, p(v)]), C.with);
    mark(f, x); f.dot(x, q(x), C.without); f.dot(x, p(x), C.with);
    f.cross((v) => ({ title: "Answer " + v.toFixed(1), rows: [[C.with, p(v).toFixed(3), "with you", p(v)], [C.without, q(v).toFixed(3), "without you", q(v)]] }));
    const r = Math.exp(Math.abs(loss(x)));
    $("e-read").textContent = r < 1.005 ? `An answer of ${x.toFixed(1)} is equally likely in both worlds.`
      : `An answer of ${x.toFixed(1)} is ${r.toFixed(2)} times as likely ${loss(x) > 0 ? "with" : "without"} you. The limit is ${Math.exp(eps).toFixed(2)}.`;
    table(host, ["Answer", "With you", "Without you", "Privacy loss"], range(95, 104, 9).map((v) => [v, p(v).toFixed(3), q(v).toFixed(3), minus(loss(v).toFixed(2))]));
  });
  mount("e-loss", ["#e-eps", "#e-x"], (host) => {
    const { eps, x, loss } = both(), top = Math.max(1, eps * 1.45);
    const f = frame(host, { label: "Privacy loss", h: 210, x: D, y: [-top, top], ylabel: "Privacy loss, ln(blue / orange)", xlabel: "Released answer", fmtY: minus });
    f.ref(eps, `+ε = ${eps.toFixed(1)}`); f.ref(-eps, `−ε = −${eps.toFixed(1)}`);
    f.line(xs.map((v) => [v, loss(v)]), C.ink);
    mark(f, x); f.dot(x, loss(x), C.ink);
    f.cross((v) => ({ title: "Answer " + v.toFixed(1), rows: [[C.ink, minus(loss(v).toFixed(2)), "privacy loss", loss(v)], ["transparent", "±" + eps.toFixed(1), "limit"]] }));
  });
}

{ // Sensitivity, incomes in thousands
  const income = [32, 48, 61, 27, 75, 54, 280, 39, 88, 45], names = ["Ada", "Ben", "Cem", "Dana", "Eli", "Fay", "Gus", "Hana", "Ivo", "Jo"];
  const Q = { count: (v) => v.length, sum: (v) => v.reduce((a, b) => a + b, 0), max: (v) => Math.max(0, ...v) };
  mount("s-plot", ["#s-c", "[name=s-q]"], (host) => {
    const c = val("s-c", kilo), q = document.querySelector("[name=s-q]:checked").value, isCount = q === "count";
    $("s-c").disabled = isCount;
    const v = income.map((x) => Math.min(x, c)), full = Q[q](v), fmt = isCount ? String : kilo, D = isCount ? 1 : c;
    const moves = v.map((_, i) => full - Q[q](v.filter((_, j) => j !== i)));
    const f = frame(host, { label: "Effect of each person leaving", h: 290, x: [0, 10], y: [0, D * 1.2], xaxis: false, ylabel: "Change in the answer if this person leaves", fmtY: fmt, yticks: isCount ? [0, 1] : undefined });
    moves.forEach((m, i) => {
      const x = f.X(i + 0.5);
      if (m > 0) markTip(f.bar(x, m, Math.min(24, f.iw / 10 - 6), C.with), `${names[i]}: ${fmt(m)}`, names[i], [[C.with, fmt(m), "change"], ["transparent", kilo(income[i]), "income"]]);
      f.text(x, f.h - 9, f.w < 480 ? names[i][0] : names[i], "middle", "tick");
    });
    f.ref(D, `Sensitivity Δ = ${fmt(D)}`);
    const clipped = income.filter((x) => x > c).length;
    $("s-read").textContent = isCount ? "Every person changes a count by exactly 1, whatever they earn."
      : `Answer on clipped data: ${kilo(full)}. On the original data: ${kilo(Q[q](income))}. ${clipped === 1 ? "1 income is" : clipped + " incomes are"} clipped.`;
    table(host, ["Person", "Income", "Change if they leave"], names.map((n, i) => [n, kilo(income[i]), fmt(moves[i])]));
  });
}

{ // Laplace mechanism
  const T = 120, W = 40, random = dp.rng(3);
  let z = [];
  const add = (n) => { for (let i = 0; i < n; i++) z.push(dp.laplaceSample(random)); };
  add(200);
  const run = mount("l-plot", ["#l-eps", "#l-d"], (host) => {
    const eps = val("l-eps"), d = val("l-d", String), b = dp.laplaceScale(d, eps), half = dp.laplaceHalfWidth(b);
    const step = b < 2 ? 1 : 2, n = (2 * W) / step, bins = Array(n).fill(0);
    let outside = 0;
    for (const s of z) { const i = Math.floor((s * b + W) / step); i >= 0 && i < n ? bins[i]++ : outside++; }
    const dens = bins.map((k) => (z.length ? k / z.length / step : 0)), top = Math.max(0.5 / b, z.length > 20 ? Math.max(...dens) : 0) * 1.15;
    const f = frame(host, { label: "Released answers and Laplace density", h: 300, x: [T - W, T + W], y: [0, top], ylabel: "Density", xlabel: `Released answer (true answer ${T})`, fmtY: (v) => +v.toFixed(3) });
    const lo = Math.max(T - W, T - half), hi = Math.min(T + W, T + half);
    el(f.svg, "rect", { x: f.X(lo), y: f.m.t, width: f.X(hi) - f.X(lo), height: f.ih, fill: "var(--soft)" });
    const fits = f.X(hi) + 80 < f.w;
    f.text(f.X(hi) + (fits ? 8 : -8), f.m.t + 16, "95% range", fits ? "start" : "end", "tick");
    if (z.length > 20) dens.forEach((v, i) => v && f.bar(f.X(T - W + (i + 0.5) * step), v, Math.max(1, (f.iw / n) - 2), C.noisy));
    else for (const s of z) if (Math.abs(s * b) < W) f.dot(T + s * b, top * 0.02, C.noisy);
    f.line([...range(T - W, T, 200), ...range(T, T + W, 200)].map((x) => [x, dp.laplacePdf(x, T, b)]), C.ink);
    f.cross((x) => { const i = Math.min(n - 1, Math.floor((x - T + W) / step)), y = dp.laplacePdf(x, T, b), a = T - W + i * step;
      return { title: `Answers ${a} to ${a + step}`, rows: [[C.noisy, bins[i], "drawn"], [C.ink, y.toFixed(3), "density", y]] }; });
    $("l-read").textContent = `Scale ${b.toFixed(1)}. 95% of answers fall within ±${half.toFixed(1)} of the truth. ${z.length} drawn${outside ? `, ${outside} beyond the edges of the chart` : ""}.`;
    const wide = Array.from({ length: 8 }, (_, i) => [T - W + i * 10, z.filter((s) => s * b >= -W + i * 10 && s * b < -W + (i + 1) * 10).length]);
    table(host, ["Released answer", "Times drawn"], wide.map(([a, k]) => [`${a} to ${a + 10}`, k]));
  });
  $("l-1").onclick = () => { add(1); run(); };
  $("l-200").onclick = () => { add(200); run(); };
  $("l-0").onclick = () => { z = []; run(); };
}

{ // Belief
  mount("b-plot", ["#b-eps", "#b-p"], (host) => {
    const eps = val("b-eps"), p = val("b-p", (v) => pct(v)), xs = range(0, 1, 200), [lo, hi] = dp.beliefBounds(p, eps);
    const f = frame(host, { label: "Belief before and after", h: 380, x: [0, 1], y: [0, 1], ylabel: "Belief after seeing the output", xlabel: "Belief before", fmtX: (v) => pct(v), fmtY: (v) => pct(v), xticks: [0, 0.25, 0.5, 0.75, 1], yticks: [0, 0.25, 0.5, 0.75, 1] });
    const up = xs.map((x) => [x, dp.beliefBounds(x, eps)[1]]), down = xs.map((x) => [x, dp.beliefBounds(x, eps)[0]]);
    f.area(up, C.with, 0.16, down); f.line(up, C.with); f.line(down, C.with);
    f.line([[0, 0], [1, 1]], "var(--base)");
    el(f.svg, "line", { x1: f.X(p), x2: f.X(p), y1: f.Y(lo), y2: f.Y(hi), stroke: C.ink, "stroke-width": 2 });
    f.dot(p, lo, C.ink); f.dot(p, hi, C.ink);
    const flip = p > 0.7;
    if (hi - lo > 0.08) { f.text(f.X(p) + (flip ? -10 : 10), f.Y(hi) + (flip ? -8 : 16), pct(hi), flip ? "end" : "start"); f.text(f.X(p) + 10, f.Y(lo) + (flip ? 16 : 14), pct(lo)); }
    f.cross((x) => { const [a, b] = dp.beliefBounds(x, eps); return { title: `Before: ${pct(x)}`, rows: [[C.with, pct(b), "highest after", b], [C.with, pct(a), "lowest after", a]] }; });
    $("b-read").textContent = eps === 0 ? "At ε = 0 the output says nothing, so the belief can't change." : `A belief of ${pct(p)} can fall to ${pct(lo)} or rise to ${pct(hi)}, and no further.`;
    table(host, ["Before", "Lowest after", "Highest after"], [0.01, 0.1, 0.25, 0.5, 0.75, 0.9, 0.99].map((x) => [pct(x), ...dp.beliefBounds(x, eps).map((v) => pct(v, 1))]));
  });
}

{ // Delta
  mount("d-plot", ["#d-eps", "#d-s"], (host) => {
    const eps = val("d-eps"), s = val("d-s"), D = [-3 * s, 1 + 4 * s], xs = range(...D, 400);
    const p = (x) => dp.normalPdf(x, 1, s), q = (x) => dp.normalPdf(x, 0, s), cap = (x) => Math.exp(eps) * q(x), top = p(1) * 1.2;
    const f = frame(host, { label: "Gaussian noise and the ceiling", h: 320, x: D, y: [0, top], ylabel: "Density", xlabel: "Answer, relative to the truth without you", fmtX: minus, fmtY: (v) => +v.toFixed(3) });
    f.area(xs.map((x) => [x, q(x)]), C.without); f.area(xs.map((x) => [x, p(x)]), C.with);
    const cross = 0.5 + eps * s * s, over = range(Math.min(cross, D[1]), D[1], 200);
    if (cross < D[1]) f.area(over.map((x) => [x, p(x)]), C.breach, 0.85, over.map((x) => [x, cap(x)]));
    f.line(xs.map((x) => [x, q(x)]), C.without); f.line(xs.map((x) => [x, p(x)]), C.with);
    let seg = [];
    const flush = () => { if (seg.length > 1) f.line(seg, "var(--ink2)", { "stroke-dasharray": "6 5" }); seg = []; };
    for (const x of xs) cap(x) <= top ? seg.push([x, cap(x)]) : flush();
    flush();
    f.cross((x) => ({ title: "Answer " + minus(x.toFixed(1)), rows: [[C.with, p(x).toFixed(3), "with you", p(x)], [C.without, q(x).toFixed(3), "without you", q(x)], ["var(--ink2)", cap(x).toFixed(3), "ceiling", cap(x)]] }));
    const d = dp.gaussianDelta(eps, s), show = d >= 0.001 ? d.toFixed(4) : d < 1e-15 ? "below 10⁻¹⁵" : d.toExponential(1).replace(/e-(\d+)/, (_, k) => " × 10⁻" + [...k].map((c) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[c]).join(""));
    $("d-read").textContent = `δ ${d < 1e-15 ? "is " : "= "}${show}. ${d > 1e-5 ? "Raise σ or ε to shrink it." : "That is within the usual target of 10⁻⁵."}`;
    table(host, ["σ", `δ at ε = ${eps.toFixed(1)}`], [0.5, 1, 1.5, 2, 3, 4, 5].map((v) => [v, minus(dp.gaussianDelta(eps, v).toExponential(2))]));
  });
}

{ // Exponential mechanism
  const opts = [["Noodle bar", 16], ["Taqueria", 14], ["Bakery", 9], ["Cafeteria", 5], ["Burger truck", 1]];
  mount("x-plot", ["#x-eps"], (host) => {
    const eps = val("x-eps", (v) => v.toFixed(2)), pr = dp.exponentialProbs(opts.map((o) => o[1]), eps);
    const cell = (t, cls = "") => { const s = document.createElement("span"); s.textContent = t; s.className = cls; return s; };
    const track = (share, text, cls) => { const t = document.createElement("div"), b = document.createElement("span"); t.className = "track " + cls; b.style.width = `calc((100% - 3.6em) * ${share})`; t.append(b, cell(text)); return t; };
    host.className = "rows three";
    host.replaceChildren(cell(""), cell("Votes", "h"), cell("Chance of being chosen", "h"),
      ...opts.flatMap(([n, v], i) => [cell(n), track(v / 16, v, "no"), track(pr[i], pct(pr[i], 1), "noisy")]));
  });
}

{ // Composition
  const spend = [["Average age", 0.5], ["Share of smokers", 0.3], ["Income table", 0.7], ["Most common job", 0.4]];
  mount("k-budget", ["[name=k-m]"], (host) => {
    const same = document.querySelector("[name=k-m]:checked").value === "same";
    const f = frame(host, { label: "Privacy budget", h: 236, x: [0, 2.2], y: [0, 1], yaxis: false, baseline: false, xticks: [0, 0.5, 1, 1.5, 2], xlabel: "Privacy budget spent, ε", m: { l: 4, r: 8, t: 4, b: 46 } });
    let at = 0;
    spend.forEach(([n, e], i) => {
      const x = same ? at : 0, y = 6 + i * 45, end = f.X(x + e);
      const r = el(f.svg, "rect", { x: f.X(x), y: y + 18, width: end - f.X(x) - 2, height: 20, rx: 4, fill: C.with });
      markTip(r, `${n}: ε = ${e}`, n, [[C.with, "ε = " + e, ""]]);
      const last = same && i === spend.length - 1;
      f.text(last ? end - 8 : f.X(x), y + 12, `${n}, ${e}`, last ? "end" : "start");
      at += e;
    });
    const total = same ? at : Math.max(...spend.map((s) => s[1]));
    el(f.svg, "line", { x1: f.X(total), x2: f.X(total), y1: 0, y2: 190, class: "ref" });
    f.text(f.X(total) + (same ? -8 : 8), same ? 20 : 60, `Total ε = ${total.toFixed(1)}`, same ? "end" : "start");
  });
  const DELTA = 1e-5;
  mount("k-plot", ["#k-eps"], (host) => {
    const eps = val("k-eps", (v) => v.toFixed(2)), ks = range(1, 200, 199), a = (k) => dp.basicComposition(eps, k), b = (k) => dp.advancedComposition(eps, k, DELTA);
    const f = frame(host, { label: "Total epsilon by number of questions", h: 290, x: [1, 200], y: [0, Math.max(a(200), b(200)) * 1.08], ylabel: "Total ε", xlabel: "Number of questions, k", xticks: [1, 50, 100, 150, 200] });
    f.line(ks.map((k) => [k, a(k)]), C.with); f.line(ks.map((k) => [k, b(k)]), C.noisy);
    f.cross((k) => ({ title: k + " questions", rows: [[C.with, a(k).toFixed(2), "adding up", a(k)], [C.noisy, b(k).toFixed(2), "advanced", b(k)]] }), Math.round);
    const win = ks.find((k) => b(k) < a(k));
    $("k-read").textContent = win ? `At ε = ${eps.toFixed(2)} each, advanced composition gives the lower total from question ${win} onward.` : `At ε = ${eps.toFixed(2)} each, adding up gives the lower total for all 200 questions shown.`;
    table(host, ["Questions", "Adding up", "Advanced"], [1, 10, 25, 50, 100, 150, 200].map((k) => [k, a(k).toFixed(2), b(k).toFixed(2)]));
  });
}

{ // Group privacy
  const EPS = 0.5, T = 100;
  mount("g-plot", ["#g-k"], (host) => {
    const k = val("g-k", String), b = 1 / EPS, D = [80, 108], xs = range(...D, 560);
    const p = (x) => dp.laplacePdf(x, T, b), q = (x) => dp.laplacePdf(x, T - k, b);
    const f = frame(host, { label: "Answers with and without the group", h: 270, x: D, y: [0, 0.29], ylabel: "Density", xlabel: "Released count" });
    f.area(xs.map((x) => [x, q(x)]), C.without); f.area(xs.map((x) => [x, p(x)]), C.with);
    f.line(xs.map((x) => [x, q(x)]), C.without); f.line(xs.map((x) => [x, p(x)]), C.with);
    f.cross((x) => ({ title: "Answer " + x.toFixed(1), rows: [[C.with, p(x).toFixed(3), "with the group", p(x)], [C.without, q(x).toFixed(3), "without", q(x)]] }));
    const r = Math.exp(k * EPS);
    $("g-read").textContent = `At ε = 0.5 per person, ${k === 1 ? "one person has" : `a group of ${k} has`} ε = ${(k * EPS).toFixed(1)}. Answers can be up to ${r < 10 ? r.toFixed(1) : Math.round(r)} times as likely in one world.`;
    table(host, ["Group size", "ε for the group", "Largest ratio"], [1, 2, 4, 8, 12].map((g) => [g, g * EPS, Math.exp(g * EPS).toFixed(1)]));
  });
}

{ // Post-processing
  const truth = [12, 7, 3, 1, 0, 5], ages = ["20s", "30s", "40s", "50s", "60s", "70s"], EPS = 0.5, random = dp.rng(8);
  let z = [];
  const redraw = () => { z = truth.map(() => dp.laplaceSample(random, 1 / EPS)); };
  do redraw(); while (!z.some((n, i) => truth[i] + n < -0.8)); // open on a case with a negative count
  const run = mount("p-plot", ["#p-round", "#p-clamp"], (host) => {
    const out = truth.map((t, i) => { let v = t + z[i]; if ($("p-round").checked) v = Math.round(v); if ($("p-clamp").checked) v = Math.max(0, v); return v; });
    const raw = truth.map((t, i) => t + z[i]), fmt = (v) => minus(Number.isInteger(v) ? String(v || 0) : v.toFixed(1));
    const f = frame(host, { label: "True and released counts by age", h: 300, x: [0, 6], y: [Math.min(-2, ...raw) * 1.35, Math.max(...truth, ...raw) * 1.15], xaxis: false, ylabel: "Patients", fmtY: minus, xlabel: "Age group", m: { b: 52 } });
    truth.forEach((t, i) => {
      const x = f.X(i + 0.5), bw = Math.min(22, f.iw / 16), rows = [[C.no, t, "true"], [C.noisy, fmt(out[i]), "released"]];
      if (t) markTip(f.bar(x - bw / 2 - 1, t, bw, C.no), `${ages[i]}: true ${t}`, ages[i], rows);
      if (out[i]) markTip(f.bar(x + bw / 2 + 1, out[i], bw, C.noisy), `${ages[i]}: released ${fmt(out[i])}`, ages[i], rows);
      f.text(x + bw / 2 + 1, out[i] < 0 ? f.Y(out[i]) + 16 : f.Y(out[i]) - 6, fmt(out[i]), "middle");
      f.text(x, f.h - 26, ages[i], "middle", "tick");
    });
    const steps = ["p-round", "p-clamp"].filter((id) => $(id).checked).length;
    $("p-read").textContent = `Privacy spent: ε = ${EPS} before cleanup${steps ? `, ε = ${EPS} after` : ""}.`;
    table(host, ["Age", "True", "Released"], ages.map((a, i) => [a, truth[i], fmt(out[i])]));
  });
  $("p-again").onclick = () => { redraw(); run(); };
}

{ // Local and central
  const small = (v) => { const p = v * 100; return (p >= 1 ? +p.toPrecision(2) : +p.toPrecision(1)) + " points"; };
  mount("t-plot", ["#t-eps"], (host) => {
    const eps = val("t-eps"), ns = range(2, 6, 80).map((e) => 10 ** e), a = (n) => dp.centralError(n, eps), b = (n) => dp.localError(n, eps);
    const f = frame(host, { label: "Error by number of people", h: 310, x: [100, 1e6], y: [1e-7, 1], logx: true, logy: true, ylabel: "Typical error, percentage points", xlabel: "Number of people", m: { l: 64, r: 18 },
      xticks: [100, 1e3, 1e4, 1e5, 1e6], yticks: [1, 1e-2, 1e-4, 1e-6], fmtX: (v) => (v === 1e6 ? "1M" : v >= 1e3 ? v / 1e3 + "K" : v), fmtY: (v) => +(v * 100).toPrecision(1) });
    f.line(ns.map((n) => [n, a(n)]), C.with); f.line(ns.map((n) => [n, Math.min(1, b(n))]), C.without);
    f.cross((n) => ({ title: `${(+n.toPrecision(2)).toLocaleString("en")} people`, rows: [[C.without, small(b(n)), "local", Math.min(1, b(n))], [C.with, small(a(n)), "central", a(n)]] }));
    const n = 1e4;
    $("t-read").textContent = `With 10,000 people, the typical error is ${small(a(n)).replace(" points", "")} percentage points in the central model and ${small(b(n)).replace(" points", "")} in the local model.`;
    table(host, ["People", "Central", "Local"], [100, 1e3, 1e4, 1e5, 1e6].map((v) => [v.toLocaleString("en"), small(a(v)), small(b(v))]));
  });
}
