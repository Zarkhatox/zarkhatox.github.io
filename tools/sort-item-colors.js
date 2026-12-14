'use strict';

// Partition the grid and the colors together, so similar colors occupy nearby
// cells in both directions. The irregular last row is included in each split.
const fs = require('node:fs');
const colors = JSON.parse(fs.readFileSync(0, 'utf8'));
const columns = Number(process.argv[2]);
const output = process.argv[3];
if (!Number.isInteger(columns) || columns < 1 || !output) throw new Error('Expected grid column count and output path');

function lab(rgb) {
  const [r, g, b] = rgb.map(value => {
    value /= 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  const xyz = [
    (r * 0.4124564 + g * 0.3575761 + b * 0.1804375) / 0.95047,
    r * 0.2126729 + g * 0.7151522 + b * 0.0721750,
    (r * 0.0193339 + g * 0.1191920 + b * 0.9503041) / 1.08883
  ].map(value => value > 0.008856 ? Math.cbrt(value) : 7.787 * value + 16 / 116);
  return [116 * xyz[1] - 16, 500 * (xyz[0] - xyz[1]), 200 * (xyz[1] - xyz[2])];
}

const entries = colors.map(color => ({ id: color.id, lab: lab(color.rgb) }));
const slots = entries.map((_, index) => ({ index, x: index % columns, y: Math.floor(index / columns) }));
const order = new Array(entries.length);

function place(items, cells) {
  if (items.length === 1) { order[cells[0].index] = items[0].id; return; }
  const xs = cells.map(cell => cell.x), ys = cells.map(cell => cell.y);
  const axis = Math.max(...xs) - Math.min(...xs) >= Math.max(...ys) - Math.min(...ys) ? 'x' : 'y';
  const middle = (Math.min(...cells.map(cell => cell[axis])) + Math.max(...cells.map(cell => cell[axis]))) / 2;
  const first = cells.filter(cell => cell[axis] <= middle);
  const second = cells.filter(cell => cell[axis] > middle);
  const ranges = [0, 1, 2].map(channel => Math.max(...items.map(item => item.lab[channel])) - Math.min(...items.map(item => item.lab[channel])));
  const channel = ranges.indexOf(Math.max(...ranges));
  items.sort((a, b) => a.lab[channel] - b.lab[channel] || a.id - b.id);
  place(items.slice(0, first.length), first);
  place(items.slice(first.length), second);
}

if (entries.length) place(entries, slots);

// The recursive partition creates broad color regions. Relax their boundaries
// as well: minimize the contrast between adjacent cells, including across rows.
// A seeded annealing pass keeps the generated layout reproducible.
const byId = new Map(entries.map(entry => [entry.id, entry]));
const neighbors = slots.map(({ index, x, y }) => [
  x > 0 ? index - 1 : -1,
  x + 1 < columns && index + 1 < slots.length ? index + 1 : -1,
  y > 0 ? index - columns : -1,
  index + columns < slots.length ? index + columns : -1
].filter(index => index >= 0));
const distance = (a, b) => {
  const left = byId.get(a).lab, right = byId.get(b).lab;
  return 1.4 * (left[0] - right[0]) ** 2 + (left[1] - right[1]) ** 2 + (left[2] - right[2]) ** 2;
};
const localCost = index => neighbors[index].reduce((sum, neighbor) => sum + distance(order[index], order[neighbor]), 0);
let seed = 0x49534141;
const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 0x100000000; };
const iterations = entries.length * 3500;
for (let step = 0; step < iterations; step++) {
  const a = Math.floor(random() * order.length), b = Math.floor(random() * order.length);
  if (a === b) continue;
  const before = localCost(a) + localCost(b);
  [order[a], order[b]] = [order[b], order[a]];
  const change = localCost(a) + localCost(b) - before;
  const temperature = 250 * (0.002 ** (step / iterations));
  if (change > 0 && random() >= Math.exp(-change / temperature)) [order[a], order[b]] = [order[b], order[a]];
}
fs.writeFileSync(output, JSON.stringify(order) + '\n');
