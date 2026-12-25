# Whitespace Squeezer: fastest Node 22 normalizer

[![make.fun · u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36](https://make.fun/badge/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36)
[![rank](https://make.fun/badge/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36/JaMorantGoat/whitespace-squeezer-fastest/rank.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36)
[![reward](https://make.fun/badge/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36/JaMorantGoat/whitespace-squeezer-fastest/reward.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36)

Entry for the make.fun bounty
[Whitespace Squeezer: fastest Node 22 normalizer](https://make.fun/bounty/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36)
($2, winner takes all, deadline 2026-12-28 11:00 UTC).

## Task

Normalize whitespace in a UTF-8 text file (0 bytes to 50 MB, LF line
endings), as fast as possible in Node 22, standard library only:

- every run of consecutive spaces/tabs collapses to a single space;
- each line is trimmed (no leading/trailing blanks);
- empty lines and the line structure are preserved exactly, and no
  trailing newline is added that the input lacks;
- only space (U+0020) and tab (U+0009) are blanks, and only LF ends a
  line — BOM, NBSP and other Unicode spaces, VT/FF and U+2028/U+2029 are
  ordinary text and pass through byte for byte.

On make.fun's graders the program runs as `node main.ts` with no
argument: it reads the only file in `/input` (`<id>.in`) and writes the
normalized bytes to `/output/<id>.out`. For local use it also accepts the
brief's form, one path argument, and writes to stdout:

```sh
node main.ts path/to/file.txt
```

## Implementation

One pass over the raw bytes of a `Buffer` — no UTF-8 decoding, no string
building, no regular expressions — so multibyte text costs the same as
ASCII and Unicode whitespace rules can never mangle it. The output is
never longer than the input and the write cursor never passes the read
cursor, so the transform runs **in place** in the input buffer: no output
allocation, no second copy. A small state machine gives each state its
own loop (line start, word, blank run); the hot word loop is a single
`b > 32` test for almost every byte, blank runs of any length are
skipped without storing, and the one owed space is emitted only when a
word actually follows — which trims line ends for free. Exactly one
whole-file read and one write, and only `node:fs` is loaded, keep
start-up and I/O minimal. See `main.ts` for the annotated code and
`REPORT.md` for measurements.
