// ── line diff for the mini-diff gutter ───────────────────────
// diffLines(oldLines, newLines) → hunks:
//   { type: 'add' | 'mod' | 'del', start, end, oldStart, oldEnd }
// start/end are 1-based inclusive line numbers in the new text (for 'del',
// start === end is the line the deletion marker sits on); oldStart/oldEnd are
// 0-based half-open indices into oldLines, used to revert a hunk.

function diffLines(a, b) {
  let pre = 0;
  while (pre < a.length && pre < b.length && a[pre] === b[pre]) pre++;
  let suf = 0;
  while (suf < a.length - pre && suf < b.length - pre &&
         a[a.length - 1 - suf] === b[b.length - 1 - suf]) suf++;

  const A = a.slice(pre, a.length - suf);
  const B = b.slice(pre, b.length - suf);
  const ops = []; // 'e' equal, 'd' delete (from A), 'i' insert (from B)

  if (A.length && B.length && A.length * B.length <= 4e6) {
    // LCS table, built from the end so the walk below runs forward.
    const n = A.length, m = B.length, w = m + 1;
    const L = new Uint32Array((n + 1) * w);
    for (let i = n - 1; i >= 0; i--) {
      for (let j = m - 1; j >= 0; j--) {
        L[i * w + j] = A[i] === B[j] ? L[(i + 1) * w + j + 1] + 1
                                     : Math.max(L[(i + 1) * w + j], L[i * w + j + 1]);
      }
    }
    let i = 0, j = 0;
    while (i < n && j < m) {
      if (A[i] === B[j]) { ops.push('e'); i++; j++; }
      else if (L[(i + 1) * w + j] >= L[i * w + j + 1]) { ops.push('d'); i++; }
      else { ops.push('i'); j++; }
    }
    while (i++ < n) ops.push('d');
    while (j++ < m) ops.push('i');
  } else {
    // empty side, or too large to diff precisely: one hunk for the middle
    for (let i = 0; i < A.length; i++) ops.push('d');
    for (let j = 0; j < B.length; j++) ops.push('i');
  }

  const hunks = [];
  let ai = pre, bi = pre, k = 0;
  while (k < ops.length) {
    if (ops[k] === 'e') { ai++; bi++; k++; continue; }
    const oldStart = ai, newStart = bi;
    while (k < ops.length && ops[k] !== 'e') {
      if (ops[k] === 'd') ai++; else bi++;
      k++;
    }
    const dels = ai - oldStart, ins = bi - newStart;
    if (ins === 0) {
      const line = Math.max(1, Math.min(newStart + 1, b.length));
      hunks.push({ type: 'del', start: line, end: line, oldStart, oldEnd: ai, newStart, newEnd: bi });
    } else {
      hunks.push({ type: dels ? 'mod' : 'add', start: newStart + 1, end: bi, oldStart, oldEnd: ai, newStart, newEnd: bi });
    }
  }
  return hunks;
}
