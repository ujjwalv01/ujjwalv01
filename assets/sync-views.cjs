// Run node assets/sync-views.cjs after editing the root README.
// The profile follows the visitor's theme. Two Markdown files pin the artwork.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '..', 'README.md'), 'utf8');
const switchBlock = /<!-- scene:start -->[\s\S]*?<!-- scene:end -->/;
const picture = /<picture><source media="\(prefers-color-scheme: dark\)" srcset="([^"]+)"><img src="([^"]+)"([^>]*)><\/picture>/g;

function tabs(mode) {
  const atRoot = mode === 'auto';
  const base = atRoot ? './assets/' : './';
  const links = { auto: atRoot ? './README.md' : '../README.md', light: base + 'light.md', dark: base + 'dark.md' };
  const choices = ['auto','light','dark'].map(key => {
    const name = key[0].toUpperCase() + key.slice(1);
    const title = key === 'auto' ? 'Follow the visitor’s theme' : 'Show the ' + key + ' artwork';
    const file = base + 'view-' + key + (mode === key ? '-on' : '') + '.svg';
    const img = '<img src="' + file + '" height="28" alt="' + name + (mode === key ? ' (selected)' : '') + '">';
    if (key === mode) return img;
    return '<a href="' + links[key] + '" title="' + title + '">' + img + '</a>';
  });
  return '<!-- scene:start -->\n<p>' + choices.join(' ') + '</p>\n<!-- scene:end -->';
}

if (!switchBlock.test(source)) throw new Error('Missing scene controls in README.md');
for (const mode of ['auto','light','dark']) {
  let md = source.replace(switchBlock, tabs(mode));
  if (mode !== 'auto') {
    md = md.replace(picture, (_, dark, light, attrs) =>
      '<img src="' + (mode === 'dark' ? dark : light) + '"' + attrs + '>'
    ).replaceAll('./assets/', './');
  }
  const file = mode === 'auto' ? '../README.md' : mode + '.md';
  fs.writeFileSync(path.join(__dirname, file), md);
}
