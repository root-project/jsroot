import assert from 'node:assert/strict';
import { createHistogram } from 'jsroot';

function setEdges(axis, edges) {
   axis.fXbins = new Float64Array(edges);
   axis.fXmin = edges[0];
   axis.fXmax = edges[edges.length - 1];
}

// The lower edge belongs to the bin. The last upper edge is overflow.
const h1 = createHistogram('TH1D', 3);
setEdges(h1.fXaxis, [0, 1, 3, 10]);
for (const x of [0.5, 1.5, 2, 4, 5, 6])
   h1.Fill(x);
assert.deepEqual(Array.from(h1.fArray), [0, 1, 2, 3, 0]);
for (const x of [-1, 0, 1, 3, 10])
   h1.Fill(x, 2);
assert.deepEqual(Array.from(h1.fArray), [2, 3, 4, 5, 2]);
assert.equal(h1.fEntries, 11);

// Uniform X and variable Y, including signed and zero weights.
const h2 = createHistogram('TH2D', 4, 2);
setEdges(h2.fYaxis, [-5, -4, 5]);
h2.Fill(2, -4, -0.5);
h2.Fill(2, -4, 0);
h2.Fill(4, -6);
assert.equal(h2.getBinContent(3, 2), -0.5);
assert.equal(h2.getBinContent(5, 0), 1);
assert.equal(h2.fEntries, 3);

// Different bin counts and edges on each axis.
const h3 = createHistogram('TH3D', 3, 2, 4);
setEdges(h3.fXaxis, [0, 1, 3, 10]);
setEdges(h3.fYaxis, [-5, -4, 5]);
setEdges(h3.fZaxis, [0, 1, 2, 3, 20]);
h3.Fill(2, -3, 4, 1.5);
h3.Fill(-1, 5, 20);
assert.equal(h3.getBinContent(2, 2, 4), 1.5);
assert.equal(h3.getBinContent(0, 3, 5), 1);
assert.equal(h3.fEntries, 2);

console.log('Histogram Fill tests passed');
