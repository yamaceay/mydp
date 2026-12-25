# mydp

An interactive introduction to differential privacy. Every concept has a figure you can change.

Site: <https://yamaceay.github.io/mydp/>

It covers differencing attacks, neighbouring datasets, randomised response, ε, sensitivity, the Laplace, Gaussian and exponential mechanisms, belief bounds, δ, composition, group privacy, post-processing, and the local and central models.

## Run it

There is nothing to build or install.

```sh
python3 -m http.server 8000 -d docs   # then open http://localhost:8000
npm test                              # checks the maths, needs Node 20+
```

## Layout

| Path | Contents |
|---|---|
| `docs/index.html` | The text |
| `docs/js/dp.js` | The maths, as pure functions |
| `docs/js/charts.js` | SVG plotting helper |
| `docs/js/main.js` | One block per figure |
| `tests/dp.test.mjs` | Tests for `dp.js` |

GitHub Pages serves the `docs` folder from `main`.

The code is for teaching. It has none of the floating-point or random-number protections that real private releases need.
