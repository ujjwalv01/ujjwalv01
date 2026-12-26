// Run after npm ci --ignore-scripts. A clean checkout should reproduce the SVGs.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const PI = require('@stdlib/constants-float64-pi');
const { align, rotate, render } = require('./spin.cjs');

const close = (actual, expected) =>
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} is not close to ${expected}`);
const x = new Float64Array([1, 0, 3]);
const z = new Float64Array([0, 1, 4]);
rotate(x, z, PI / 2);
[0, 1, 4].forEach((v, i) => close(x[i], v));
[-1, 0, -3].forEach((v, i) => close(z[i], v));
rotate(x, z, -PI / 2);
[1, 0, 3].forEach((v, i) => close(x[i], v));
[0, 1, 4].forEach((v, i) => close(z[i], v));
align(x, z, 3, 4);
close(x[2], 5);
close(z[2], 0);

const images = render();
const svg = images['dumbbell.svg'];
assert.equal((svg.match(/class="pose"/g) || []).length, 96);
assert(!images['still.svg'].includes('animation:'));
for (const [name, code] of Object.entries(images)) {
  assert.ok(
    fs.readFileSync(path.join(__dirname, name), 'utf8') === code,
    name + ' differs from the generator. Run npm run build if the edit was intentional.',
  );
}
console.log('OK: quarter turn, inverse, alignment, 96 poses, exact SVGs.');
