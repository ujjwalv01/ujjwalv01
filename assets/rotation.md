[← Back to the desk](../README.md)

# How stdlib spins the dumbbell

<p align="center"><picture><source media="(prefers-reduced-motion: reduce)" srcset="./still.svg"><img src="./dumbbell.svg" width="315" alt="Hex dumbbell built from code characters turning around a vertical axis."></picture></p>

I used [stdlib](https://github.com/stdlib-js/stdlib) to turn two blocks of `0`, `1`, `{}` and `<>` into a rotating dumbbell. [See the generator](./spin.cjs).

### Try a quarter-turn

Imagine looking down at the dumbbell. The mint plate starts at `(1, 0)` in the x–z plane. Where does this turn take it?

```js
const x = new Float64Array([1])
const z = new Float64Array([0])
const [s, c] = sincos(PI / 2)

drot(1, x, 1, z, 1, c, s)
```

<details>
<summary><strong>Show the new position</strong></summary>

**(0, −1)** to floating-point precision. The new x is `cx + sz` and the new z is `cz − sx`. The first coordinate comes out very close to zero.

</details>

### From a point to 96 frames

1. [`drotg`](https://github.com/stdlib-js/blas-base-drotg) turns two camera directions into rotation coefficients. I worked on [how this routine returns its results](https://github.com/stdlib-js/stdlib/pull/16954) and [its method names](https://github.com/stdlib-js/stdlib/pull/17609).
2. [`sincos`](https://github.com/stdlib-js/math-base-special-sincos) gives the sine and cosine of each frame’s angle.
3. [`drot`](https://github.com/stdlib-js/blas-base-drot) rotates the viewing rays in the opposite direction. For each cell in a 50 × 24 grid, the first surface a ray hits determines which character appears.

GitHub displays the finished SVG. One loop takes six seconds.

<details>
<summary><strong>Rebuild the animation with Node.js</strong></summary>

From the folder containing the README, run these commands.

```sh
cd assets
npm ci --ignore-scripts
npm test
npm run build
```

The test checks a quarter-turn, its inverse, the camera alignment and both SVGs against a fresh render. Only the SVGs need to be loaded to display the animation.

</details>

[Go back to the workout question](../README.md#which-set-of-reps-is-steadier)
