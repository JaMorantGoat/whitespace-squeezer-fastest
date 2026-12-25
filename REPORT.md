# Report

Bounty: https://make.fun/bounty/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36
($2 winner-takes-all, deadline 2026-12-28 11:00 UTC / 19:00 Asia/Shanghai.)

## What the kit clarified

The public brief says "one path argument, write to stdout", but the kit's
`competition.yaml` rules override that for grading: the grader runs
`node main.ts` with **no argument**, reads the only file in `/input`
(`<id>.in`) and expects `/output/<id>.out`; stdout is not the answer and
more than 1 MiB on stdout/stderr fails the test. `main.ts` therefore
supports both forms: no argument = grader mode, one path argument =
brief mode writing to stdout. Other kit facts the implementation is
built around:

- Only space/tab are blanks, only LF ends a line; BOM, NBSP, other
  Unicode spaces, VT/FF, U+0085/U+2028/U+2029 are ordinary text, present
  in every non-empty hidden test — hence byte-level processing with no
  `\s`, `trim()` or UTF-8 decoding.
- Hidden tests: 10 files, 43 MB total, largest 8.7 MB, one empty file
  (must still create an empty output file, exit 0), two 200,000-blank
  runs inside lines (quadratic regexes fail), answer compared byte for
  byte, 2.05 s wall cap per test, repo at most 1 MiB, no child
  processes.
- Kit reference timings (their test machine, CPU beyond a do-nothing
  entry, all 10 hidden tests): latin1-string + regex reference 0.53 s,
  plain regexes 0.99 s, split/join 0.93 s, copy-unchanged-stretches
  0.40 s, chunked byte pass 0.25 s, Buffer byte pass 0.24 s.

## Implementation

In-place single pass over the input `Buffer` with a per-state loop
(line start / word / blank run); see the header comment in `main.ts`.
No output allocation, no decoding, no regex, one read + one write,
only `node:fs` loaded.

Alternatives measured in-process (best of 11 interleaved runs per
dataset, 9 synthetic/practice datasets totalling ~17.7 MB, this VM under
heavy parallel load so treat as relative only): state-machine DFA
23.7 ms summed best vs 26.8 ms for a single-loop state-variable byte
pass, 25.7 ms for a three-comparison word loop, and SWAR 4/8-byte
chunk checks / `indexOf` stretch-copying / clean-prefix scanning all
slower overall on dirty text (they only won on fully clean or
long-word Unicode text, and added code that must also tier up in a
fresh process per test). The DFA was kept.

## Verification

- All 6 kit public examples (`ex1`–`ex5`, `p1-practice` 2.8 MB)
  byte-identical to the kit's reference outputs, including the
  200,000-blank runs.
- Local test script (kept outside the entry repo, since it spawns
  processes and entries must not): 100 tests pass — brief examples, empty file,
  no-trailing-LF, all-blank lines, tabs/mixed runs, 200k runs, BOM,
  NBSP, VT/FF, Unicode spaces, UTF-8/emoji, literal `\t`, plus 80
  seeded fuzz cases against an independent byte-wise reference.
- Grader mode exercised locally with `/input/f99.in` → `/output/f99.out`
  and with an empty input file (empty output created, exit 0).
- 50 MB synthetic mixed file: output 43,538,671 bytes, idempotent,
  zero tabs/double-spaces/space-before-LF/LF-before-space in output;
  best wall time 1.12 s over 5 fresh-process runs on this VM while it
  was heavily loaded by parallel work (load average ~6 on 4 cores;
  a do-nothing Node start alone measured ~0.19 s wall here vs ~0.05 s
  CPU on the kit's test machine), so this is a correctness/scale check,
  not a grader-comparable timing. Steady-state in-process throughput
  on the 2.8 MB practice file was ~380 MB/s (7.4 ms best).

## Self-assessment

Correctness: high confidence — byte-exact on all public examples and
fuzz, and the tricky character classes are handled by construction.
Speed: the design matches the fastest method family the kit itself
measured (single byte pass, 0.24 s) with a leaner inner loop and no
output allocation, so it should be competitive; the remaining risk is
that a rival's clean-text or SWAR specialization wins enough on the
clean/long-word tests to offset its losses elsewhere, and fresh-process
JIT behaviour on the grader cannot be measured from this loaded VM.
