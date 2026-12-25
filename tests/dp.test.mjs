import test from "node:test";
import assert from "node:assert/strict";
import * as dp from "../docs/js/dp.js";

const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);
const integrate = (f, a, b, n = 200000) => {
  const h = (b - a) / n;
  let s = 0;
  for (let i = 0; i < n; i++) s += f(a + (i + 0.5) * h);
  return s * h;
};

test("Laplace noise keeps the probability ratio within e^eps", () => {
  for (const eps of [0.1, 1, 3]) {
    const b = dp.laplaceScale(1, eps);
    let worst = 0;
    for (let x = -30; x <= 30; x += 0.1)
      worst = Math.max(worst, Math.abs(Math.log(dp.laplacePdf(x, 1, b) / dp.laplacePdf(x, 0, b))));
    near(worst, eps, 1e-9);
  }
});
test("Laplace density, interval and samples agree", () => {
  const w = dp.laplaceHalfWidth(2);
  near(integrate((x) => dp.laplacePdf(x, 0, 2), -w, w), 0.95, 1e-5);
  const r = dp.rng(1), n = 200000;
  let abs = 0, sum = 0;
  for (let i = 0; i < n; i++) { const v = dp.laplaceSample(r, 2); abs += Math.abs(v); sum += v; }
  near(abs / n, 2, 0.03);
  near(sum / n, 0, 0.03);
});
test("normal CDF", () => {
  near(dp.normalCdf(0), 0.5);
  near(dp.normalCdf(1.959963985), 0.975, 1e-9);
  near(dp.normalCdf(-5) / 2.866515719e-7, 1, 1e-6);
});
test("Gaussian delta equals the area above the e^eps ceiling", () => {
  for (const [eps, s] of [[1, 1.5], [0.5, 1], [2, 0.6]])
    near(dp.gaussianDelta(eps, s),
      integrate((x) => Math.max(0, dp.normalPdf(x, 1, s) - Math.exp(eps) * dp.normalPdf(x, 0, s)), -20, 20), 1e-6);
});
test("randomised response", () => {
  near(dp.rrEpsilon(0.5), Math.log(3));
  near(Math.log(dp.rrYes(true, 0.7) / dp.rrYes(false, 0.7)), dp.rrEpsilon(0.7));
  near(dp.rrEstimate(0.3 * dp.rrYes(true, 0.5) + 0.7 * dp.rrYes(false, 0.5), 0.5), 0.3);
});
test("exponential mechanism is a distribution and respects eps", () => {
  const a = dp.exponentialProbs([30, 27, 5], 0.8), b = dp.exponentialProbs([29, 28, 6], 0.8);
  near(a.reduce((x, y) => x + y), 1);
  a.forEach((p, i) => assert.ok(Math.abs(Math.log(p / b[i])) <= 0.8 + 1e-12));
});
test("composition: advanced loses at small k and wins at large k", () => {
  assert.ok(dp.advancedComposition(0.1, 5, 1e-5) > dp.basicComposition(0.1, 5));
  assert.ok(dp.advancedComposition(0.1, 100, 1e-5) < dp.basicComposition(0.1, 100));
});
test("belief bounds", () => {
  const [lo, hi] = dp.beliefBounds(0.5, Math.log(3));
  near(lo, 0.25); near(hi, 0.75);
});
test("local error matches the variance of randomised response", () => {
  // At a true share of 0 every report is Bernoulli(1-q); the estimator divides by t.
  const t = 0.5, eps = dp.rrEpsilon(t), q = dp.rrYes(true, t), n = 1000;
  near(dp.localError(n, eps), Math.sqrt((q * (1 - q)) / n) / t, 1e-12);
});
