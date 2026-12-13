// Run with: node tests.js
const assert = require("assert");
const { simulate, parseRefs } = require("./script.js");

const refs = parseRefs("7 0 1 2 0 3 0 4 2 3");
const f = (a, r, n) => simulate(a, r, n).faults;

console.log("FIFO", f("FIFO", refs, 3));
console.log("LRU ", f("LRU", refs, 3));
console.log("OPT ", f("OPT", refs, 3));

assert.strictEqual(f("FIFO", refs, 3), 9);
assert.strictEqual(f("LRU", refs, 3), 8);
assert.strictEqual(f("OPT", refs, 3), 6);

// Classic textbook string (20 pages, 3 frames): FIFO 15, LRU 12, OPT 9
const book = parseRefs("7 0 1 2 0 3 0 4 2 3 0 3 2 1 2 0 1 7 0 1");
assert.strictEqual(f("FIFO", book, 3), 15);
assert.strictEqual(f("LRU", book, 3), 12);
assert.strictEqual(f("OPT", book, 3), 9);

// Belady's anomaly
const b = parseRefs("1 2 3 4 1 2 5 1 2 3 4 5");
assert.strictEqual(f("FIFO", b, 3), 9);
assert.strictEqual(f("FIFO", b, 4), 10);

// Optimal is never worse than any other algorithm
for (let t = 0; t < 300; t++) {
  const r = Array.from({ length: 25 }, () => Math.floor(Math.random() * 7));
  const n = 1 + Math.floor(Math.random() * 5);
  const opt = f("OPT", r, n);
  for (const a of ["FIFO", "LRU", "CLOCK", "LFU"]) assert.ok(opt <= f(a, r, n), `${a} beat OPT`);
}

assert.throws(() => parseRefs("1 two 3"));
console.log("All tests passed.");
