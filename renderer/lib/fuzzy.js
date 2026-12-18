// ── Sublime-style fuzzy matching ─────────────────────────────
// Characters of the query must appear in order in the target. Matches at
// word starts (after / \ _ - . space, or a camelCase hump) and runs of
// consecutive characters score higher, and matches inside the file's base
// name beat matches in its directories. Returns { score, indices } or null.

function isBoundary(t, j) {
  if (j === 0) return true;
  const p = t[j - 1], c = t[j];
  if ('/\\_-. :@'.includes(p)) return true;
  return p >= 'a' && p <= 'z' && c >= 'A' && c <= 'Z';
}

function fuzzyMatch(query, target) {
  const q = query.replace(/\s+/g, '').toLowerCase();
  if (!q) return { score: 0, indices: [] };
  const t = target.length > 512 ? target.slice(0, 512) : target;
  const tl = t.toLowerCase();
  const n = q.length, m = tl.length;
  if (n > m) return null;

  // quick subsequence reject
  for (let i = 0, j = 0; i < n; i++, j++) {
    j = tl.indexOf(q[i], j);
    if (j < 0) return null;
  }

  const baseStart = Math.max(t.lastIndexOf('/'), t.lastIndexOf('\\')) + 1;
  const NEG = -1e9;
  const score = new Float64Array(n * m).fill(NEG);
  const from  = new Int32Array(n * m).fill(-1);

  const charScore = j => 1 + (isBoundary(t, j) ? 8 : 0) + (j >= baseStart ? 3 : 0) + (j === baseStart ? 4 : 0);

  for (let j = 0; j < m; j++) {
    if (tl[j] === q[0]) score[j] = charScore(j) - j * 0.02;
  }
  for (let i = 1; i < n; i++) {
    let runBest = NEG, runArg = -1;
    const prevRow = (i - 1) * m, row = i * m;
    for (let j = i; j < m; j++) {
      // best predecessor strictly before j-1 (non-consecutive)
      const k = j - 2;
      if (k >= 0 && score[prevRow + k] > runBest) { runBest = score[prevRow + k]; runArg = k; }
      if (tl[j] !== q[i]) continue;
      const cs = charScore(j);
      const consec = score[prevRow + j - 1];
      let best = NEG, arg = -1;
      if (consec > NEG) { best = consec + cs + 6; arg = j - 1; }
      if (runArg >= 0 && runBest - 0.5 + cs > best) { best = runBest - 0.5 + cs; arg = runArg; }
      score[row + j] = best;
      from[row + j]  = arg;
    }
  }

  const last = (n - 1) * m;
  let bestJ = -1, bestScore = NEG;
  for (let j = n - 1; j < m; j++) if (score[last + j] > bestScore) { bestScore = score[last + j]; bestJ = j; }
  if (bestJ < 0) return null;

  const indices = new Array(n);
  for (let i = n - 1, j = bestJ; i >= 0; i--) { indices[i] = j; j = from[i * m + j]; }
  return { score: bestScore - m * 0.01, indices };
}

// Wraps matched characters in <b> for list rendering; escapes everything.
function highlightMatches(text, indices) {
  const set = new Set(indices || []);
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i].replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    out += set.has(i) ? `<b>${ch}</b>` : ch;
  }
  return out;
}
