// Whitespace Squeezer: fastest Node 22 normalizer
// https://make.fun/bounty/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36
//
// Contract (make.fun grader): run as `node main.ts` with no argument; read
// the only file in /input (<id>.in) and write the normalized bytes to
// /output/<id>.out, exit 0. For local use, `node main.ts <path>` reads that
// file and writes the normalized bytes to stdout instead (the brief's form).
//
// Normalization: every run of spaces/tabs inside a line becomes one space;
// a run at the start or end of a line is removed; LF bytes are kept exactly
// (empty lines stay, no trailing LF is added). Only space (0x20) and tab
// (0x09) are blanks and only LF (0x0A) ends a line; every other byte --
// including UTF-8 multibyte sequences, BOM, NBSP, VT and FF -- is ordinary
// text and is copied unchanged.
//
// Why it is fast:
//  * One pass over the raw bytes of a Buffer. No UTF-8 decoding, no string
//    building, no regular expressions, so multibyte text costs the same as
//    ASCII and can never be mangled by Unicode whitespace rules.
//  * The output is never longer than the input and the write cursor never
//    passes the read cursor, so the transform runs in place in the input
//    buffer: no output allocation and no second copy.
//  * A small state machine with a dedicated loop per state (line start,
//    word, blank run). The hot word loop is a single `b > 32` test for
//    almost every byte; blank runs are skipped without storing anything,
//    and the one owed space is emitted only when a word actually follows,
//    which is what trims line ends for free.
//  * Exactly one read and one write of the whole file, and only node:fs is
//    loaded, keeping Node start-up and module loading minimal.

import { readFileSync, readdirSync, writeFileSync, writeSync } from 'node:fs';

// Squeeze `buf` in place; return the number of valid output bytes at its
// start. Invariant: w <= i at all times, so storing buf[w] can never
// overwrite a byte that has not been read yet.
function squeeze(buf) {
  const n = buf.length;
  let i = 0; // read cursor
  let w = 0; // write cursor

  outer: while (i < n) {
    // Line start: drop leading blanks, keep empty lines.
    while (i < n) {
      const b = buf[i];
      if (b === 32 || b === 9) i++;
      else if (b === 10) { buf[w++] = 10; i++; }
      else break;
    }
    if (i >= n) break;

    // Inside a line: alternate word / blank-run until LF or EOF.
    while (true) {
      // Word: copy every byte that is not space, tab or LF. Bytes above
      // 32 (all printable ASCII and every UTF-8 lead/continuation byte)
      // take the first branch; control bytes other than tab/LF (VT, FF,
      // ...) are ordinary text too and take the second.
      while (i < n) {
        const b = buf[i];
        if (b > 32) { buf[w++] = b; i++; }
        else if (b < 32 && b !== 9 && b !== 10) { buf[w++] = b; i++; }
        else break;
      }
      if (i >= n) break outer;
      if (buf[i] === 10) { buf[w++] = 10; i++; break; }

      // Blank run: skip it whole, however long. Emit the single owed
      // space only if another word follows on this line; if LF or EOF
      // follows, the run was trailing whitespace and disappears.
      i++;
      while (i < n && (buf[i] === 32 || buf[i] === 9)) i++;
      if (i >= n) break outer;
      if (buf[i] === 10) { buf[w++] = 10; i++; break; }
      buf[w++] = 32;
    }
  }
  return w;
}

const arg = process.argv[2];
if (arg !== undefined) {
  const buf = readFileSync(arg);
  const w = squeeze(buf);
  for (let off = 0; off < w;) off += writeSync(1, buf.subarray(off, w));
} else {
  const name = readdirSync('/input')[0];
  const buf = readFileSync('/input/' + name);
  const w = squeeze(buf);
  const out = name.endsWith('.in') ? name.slice(0, -3) + '.out' : name + '.out';
  writeFileSync('/output/' + out, buf.subarray(0, w));
}
