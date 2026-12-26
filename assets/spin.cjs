// In assets/, run npm ci --ignore-scripts, then npm run build.
// The published profile only needs the generated images to play the loop.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const PI = require('@stdlib/constants-float64-pi');
const sincos = require('@stdlib/math-base-special-sincos');
const drotg = require('@stdlib/blas-base-drotg');
const drot = require('@stdlib/blas-base-drot');
const { abs, floor } = Math;

const W = 50,
  H = 24,
  dx = 6.3,
  dy = 9.5;
const N = 96,
  sec = 6;
const near = 158,
  step = 1.25;
const samples = floor((2 * near) / step) + 1;
const size = W * H * samples;
const chars = (s) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

// Aim the camera with direction vectors. drotg returns [r, z, cosine, sine].
// For example, [1, -0.314823] means the bar rises about 31.5 units per
// 100 units to the right. Only the last two entries are needed by drot.
function align(a, b, run, rise) {
  const [, , c, s] = drotg(run, rise);
  drot(a.length, a, 1, b, 1, c, s);
}

// Each cell owns one contiguous ray, ordered from near to far.
// The camera is fixed, so only build and tilt these rays once.
function cameraRays() {
  const x = new Float64Array(size);
  const y = new Float64Array(size);
  const z = new Float64Array(size);
  let p = 0;
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      for (let t = 0; t < samples; t++, p++) {
        x[p] = (i - (W - 1) / 2) * dx;
        y[p] = (j - (H - 1) / 2) * dy;
        z[p] = near - t * step;
      }
    }
  }
  align(x, y, 1, -0.314823);
  align(y, z, 1, 0.415739);
  return { x, y, z };
}

// drot updates both coordinate arrays in place. For a positive angle
// a point at (1,0) travels toward (0,-1) in the x–z plane.
function rotate(x, z, angle) {
  const [s, c] = sincos(angle);
  drot(x.length, x, 1, z, 1, c, s);
}

function frame(k, rays, xs, zs) {
  // Inverse rotation: cast the camera rays against a stationary object.
  // Reset from the camera for each pose to avoid accumulated drift.
  xs.set(rays.x);
  zs.set(rays.z);
  rotate(xs, zs, (-2 * PI * k) / N);
  const rows = [];
  for (let j = 0; j < H; j++) {
    let s = '',
      tint = '',
      start = 0,
      parts = '';
    // Group adjacent characters with the same ink into one SVG text node.
    function flush() {
      if (!s) return;
      parts +=
        '<text x="' +
        (start * dx).toFixed(1) +
        '" class="' +
        tint +
        '">' +
        chars(s) +
        '</text>';
      s = '';
    }
    for (let i = 0; i < W; i++) {
      let ch = '',
        col = '';
      const startRay = (j * W + i) * samples;
      for (let p = startRay; p < startRay + samples; p++) {
        const raw = xs[p],
          x = abs(raw),
          y = rays.y[p],
          z = zs[p];
        // The maximum of three projections cuts out a regular hexagon.
        const h = Math.max(abs(z), abs(y * 0.866 + z * 0.5), abs(y * 0.866 - z * 0.5));
        const hue = raw > 0 ? 'm' : 'a';
        if (x > 136 || h > 53) continue;
        if (x <= 64 && y * y + z * z <= 17 * 17) {
          ch = ['=', '+', '=', '=', ':', '/', '/', '+', '-', '-'][abs(floor(raw / 7)) % 10];
          if (y < -5 || y > 6) ch = '=';
          col = y < 5 ? 's' : 'v';
          break;
        }
        if (x >= 49 && x <= 64 && h < 24) {
          ch = x < 57 ? '|' : '#';
          col = 's';
          break;
        }
        if (x < 62) continue;
        // Bevel the edges, then narrow the end cap around the axle.
        const height = x < 70 ? x - 17 : x < 120 ? 53 : x < 128 ? 173 - x : x < 132 ? 21 : 12;
        if (h > height) continue;
        // Sample the glyph pattern in object space so that it turns with the iron.
        const g = Math.max(0, floor((raw + 136) / 7)),
          r = floor((y + 63) / 10),
          u = floor((z + 54) / 6);
        const dig = (r + u + g) % 2;
        if (x > 131) {
          ch = '@';
          col = 's';
        } else if (x > 127) {
          if (h < 22) {
            ch = '+';
            col = hue + '2';
          } else if (h < 29) {
            ch = '.';
            col = hue + '0';
          } else if (h < 40) {
            ch = dig ? '1' : '0';
            col = hue + '1';
          } else {
            ch = '#';
            col = hue + '2';
          }
        } else if (x < 70 || x > 119) {
          ch = h > 50 ? '#' : z > 0 ? '}' : '{';
          col = hue + '2';
        } else if (x > 89 && x < 96) {
          ch = '|';
          col = hue + '2';
        } else {
          const idx = (floor(x / 7) + r * 2 + u * 3) % 12;
          ch = ['0', '1', '{', '}', '1', '0', '<', '>', '1', '0', '+', '+'][idx];
          col = hue + (y < -25 ? '2' : y > 20 ? '0' : '1');
        }
        break;
      }
      if (tint !== col) {
        flush();
        tint = col;
        start = i;
      }
      s += ch;
    }
    flush();
    if (parts)
      rows.push('<g transform="translate(0 ' + (j * dy + 8) + ')">' + parts + '</g>');
  }
  return rows.join('');
}
const colors = {
  dark: [
    '#b8794a',
    '#ffba68',
    '#ffe6a8',
    '#308c8d',
    '#54e5b4',
    '#b9ffe9',
    '#eef3ff',
    '#94a8ca',
  ],
  light: [
    '#b86327',
    '#a94800',
    '#6b2c0c',
    '#39a88a',
    '#087866',
    '#03483f',
    '#152b54',
    '#536e93',
  ],
};
function css(mode) {
  return ['a0', 'a1', 'a2', 'm0', 'm1', 'm2', 's', 'v']
    .map((x, i) => '.' + x + '{fill:' + colors[mode][i] + '}')
    .join('');
}
const svg =
  '<svg xmlns="http://www.w3.org/2000/svg" width="315" height="228" viewBox="0 0 315 228" role="img" aria-label="Rotating 3D dumbbell made of code"><title>After Hours in the Loop · ASCII dumbbell</title><style>text{font:700 10.45px monospace}' +
  css('dark') +
  '@media(prefers-color-scheme:light){' +
  css('light') +
  '}</style>';

function render() {
  const rays = cameraRays();
  const xs = new Float64Array(size),
    zs = new Float64Array(size);
  const frames = Array.from({ length: N }, (_, k) => frame(k, rays, xs, zs));
  // Every pose gets one frame of the six-second loop. The first pose is
  // also a complete still for clients without animation or with reduced motion.
  const timing = `<style>
.pose{animation:tick ${sec}s step-end infinite}
@keyframes tick{0%{visibility:visible}${(100 / N).toFixed(7)}%{visibility:hidden}}
@media(prefers-reduced-motion:reduce){.pose{animation:none}}
</style>`;
  const poses = frames.map(
    (markup, i) =>
      `<g class="pose" visibility="${i === 0 ? 'visible' : 'hidden'}" style="animation-delay:${(i * sec) / N}s">${markup}</g>`,
  );

  return {
    'dumbbell.svg': svg + timing + poses.join('') + '</svg>',
    'still.svg': svg + frames[0] + '</svg>',
  };
}

if (require.main === module) {
  for (const [name, content] of Object.entries(render())) {
    fs.writeFileSync(path.join(__dirname, name), content);
  }
}
module.exports = { align, rotate, render };
