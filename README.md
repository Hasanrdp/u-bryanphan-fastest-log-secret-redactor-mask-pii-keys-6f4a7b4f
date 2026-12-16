# Fastest Log Secret Redactor: Mask PII & Keys

[![make.fun · u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f.svg)](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)
[![rank](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/Hasanrdp/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)
[![reward](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/Hasanrdp/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)

Entry for the [make.fun](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)
bounty "Fastest Log Secret Redactor: Mask PII & Keys". `main.ts` (Node.js,
standard library only) reads the single `/input/<id>.in` log file and writes
`/output/<id>.out` with API tokens replaced by `[KEY]`, email addresses by
`[EMAIL]` and 16-digit card sequences by `[CARD]`, in that order, leaving
every other byte untouched.

How it stays fast:

- The file is read and written as latin1. All three patterns only involve
  ASCII characters and a JavaScript word character without the `u` flag is
  `[A-Za-z0-9_]`, so non-ASCII bytes pass through exactly while the cost of
  UTF-8 decoding and re-encoding a megabyte of log text is skipped.
- The key and card passes are plain regex replaces; the native engine scans
  faster than a hand-written loop for both.
- The email pass is hand-written and anchored on `@` via `indexOf`, because
  the email regex backtracks badly over long word runs with no `@` in them
  (roughly 40x slower on the practice log). Scanning outwards from each `@`
  with a character-class table reproduces the regex's leftmost, greedy
  semantics exactly, including domains that give back characters until a dot
  followed by two letters can end the match.

Verified byte-for-byte against all four public examples in the kit
(including the 1.8 MB practice log) and against the brief's three reference
replace calls on randomized adversarial logs mixing near-miss keys, broken
emails, card look-alikes, CRLF line ends and non-ASCII text.
