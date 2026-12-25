// The maths behind every figure. Pure functions, no DOM.
// Teaching code: do not use it to protect real data. Production libraries also
// defend against floating-point attacks and use a cryptographic random source.

/** Small seeded generator, so the figures look the same on every load. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Laplace mechanism
export const laplaceScale = (sensitivity, eps) => sensitivity / eps;
export const laplacePdf = (x, mu, b) => Math.exp(-Math.abs(x - mu) / b) / (2 * b);
export function laplaceSample(random, b = 1) {
  const u = random() - 0.5;
  return -b * Math.sign(u) * Math.log(Math.max(1 - 2 * Math.abs(u), Number.MIN_VALUE));
}
/** Half-width of the interval that holds the noise with the given probability. */
export const laplaceHalfWidth = (b, prob = 0.95) => b * Math.log(1 / (1 - prob));

// Gaussian mechanism
export const normalPdf = (x, mu, s) => Math.exp(-((x - mu) ** 2) / (2 * s * s)) / (s * Math.sqrt(2 * Math.PI));
/** Standard normal CDF: series near zero, continued fraction in the tails. */
export function normalCdf(z) {
  const a = Math.abs(z);
  if (a > 38) return z > 0 ? 1 : 0;
  let upper;
  if (a < 3) {
    let term = a, sum = a;
    for (let k = 1; k < 100; k++) { term *= (a * a) / (2 * k + 1); sum += term; }
    upper = 0.5 - sum * normalPdf(a, 0, 1);
  } else {
    let f = a;
    for (let k = 100; k > 0; k--) f = a + k / f;
    upper = normalPdf(a, 0, 1) / f;
  }
  return z > 0 ? 1 - upper : upper;
}
/** Exact delta of Gaussian noise at a given epsilon (Balle and Wang, 2018). */
export function gaussianDelta(eps, sigma, sensitivity = 1) {
  const a = sensitivity / (2 * sigma), c = (eps * sigma) / sensitivity;
  return Math.max(0, normalCdf(a - c) - Math.exp(eps) * normalCdf(-a - c));
}

// Randomised response: with probability t tell the truth, otherwise flip a fair coin
export const rrYes = (truth, t) => (truth ? t : 0) + (1 - t) / 2;
export const rrEpsilon = (t) => Math.log((1 + t) / (1 - t));
export const rrEstimate = (reportedRate, t) => (reportedRate - (1 - t) / 2) / t;

// Exponential mechanism
export function exponentialProbs(scores, eps, sensitivity = 1) {
  const best = Math.max(...scores);
  const w = scores.map((s) => Math.exp((eps * (s - best)) / (2 * sensitivity)));
  const total = w.reduce((a, b) => a + b, 0);
  return w.map((v) => v / total);
}

// Composition of k mechanisms, each eps-DP
export const basicComposition = (eps, k) => k * eps;
export const advancedComposition = (eps, k, delta) =>
  Math.sqrt(2 * k * Math.log(1 / delta)) * eps + k * eps * (Math.exp(eps) - 1);

/** Lowest and highest belief an observer can hold after seeing one eps-DP output. */
export function beliefBounds(prior, eps) {
  const f = (r) => (r * prior) / (r * prior + 1 - prior);
  return [f(Math.exp(-eps)), f(Math.exp(eps))];
}

// Standard error when estimating the share of n people who say yes
export const centralError = (n, eps) => Math.SQRT2 / (eps * n);
export const localError = (n, eps) => Math.exp(eps / 2) / ((Math.exp(eps) - 1) * Math.sqrt(n));
