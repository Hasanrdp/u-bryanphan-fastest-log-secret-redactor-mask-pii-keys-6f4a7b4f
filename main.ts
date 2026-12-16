// Log secret redactor: mask API keys, emails and card numbers, in that order.
//
// Every pattern only involves ASCII characters, and a JavaScript word
// character without the u flag is [A-Za-z0-9_], so reading and writing the
// file as latin1 keeps each non-ASCII byte exactly as it was while skipping
// UTF-8 decoding and re-encoding of a megabyte of log text.
//
// The key and card passes are plain regex replaces: the native engine scans
// faster than a hand-written loop. The email pass is hand-written instead,
// because the email regex backtracks badly over long word runs that contain
// no '@' (about 40x slower on the practice log). Anchoring on '@' with
// indexOf and scanning outwards reproduces the regex exactly:
//   - the local part is the maximal run of local characters before '@';
//   - the domain is the maximal run of domain characters after '@', and the
//     match ends after the letters following the last dot in that run that
//     is followed by at least two letters (the regex's greedy domain part
//     backtracks to exactly that dot), provided at least one domain
//     character precedes the dot;
//   - after a match, scanning resumes at its end; after a failed '@', the
//     next '@' is tried, and its local run may reach back over the failed
//     domain, just as the regex retrying later start positions would.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

// Character classes for the email pass, as bit flags in one table.
const LOCAL = 1, DOMAIN = 2, LETTER = 4;
const CLASS = new Uint8Array(256);
for (let c = 48; c <= 57; c++) CLASS[c] = LOCAL | DOMAIN;          // 0-9
for (let c = 65; c <= 90; c++) CLASS[c] = LOCAL | DOMAIN | LETTER; // A-Z
for (let c = 97; c <= 122; c++) CLASS[c] = LOCAL | DOMAIN | LETTER; // a-z
CLASS[46] = LOCAL | DOMAIN; // .
CLASS[45] = LOCAL | DOMAIN; // -
CLASS[95] = LOCAL;          // _
CLASS[37] = LOCAL;          // %
CLASS[43] = LOCAL;          // +

function redactEmails(text: string): string {
  let at = text.indexOf('@');
  if (at < 0) return text;
  const n = text.length;
  const parts: string[] = [];
  let copied = 0; // everything before this is already in parts
  while (at >= 0) {
    let start = at;
    while (start > copied && (CLASS[text.charCodeAt(start - 1)] & LOCAL)) start--;
    if (start < at) {
      let i = at + 1, dot = -1;
      while (i < n && (CLASS[text.charCodeAt(i)] & DOMAIN)) {
        if (text.charCodeAt(i) === 46 && i > at + 1 &&
            (CLASS[text.charCodeAt(i + 1)] & LETTER) &&
            (CLASS[text.charCodeAt(i + 2)] & LETTER)) dot = i;
        i++;
      }
      if (dot >= 0) {
        let end = dot + 1;
        while (end < n && (CLASS[text.charCodeAt(end)] & LETTER)) end++;
        parts.push(text.slice(copied, start), '[EMAIL]');
        copied = end;
        at = text.indexOf('@', end);
        continue;
      }
    }
    at = text.indexOf('@', at + 1);
  }
  if (!parts.length) return text;
  parts.push(text.slice(copied));
  return parts.join('');
}

const name = readdirSync('/input')[0];
let text = readFileSync('/input/' + name, 'latin1');

// Pass 1: API tokens. A match may start inside a word; there is no boundary.
text = text.replace(/(?:sk|pk|mfk)_[-\w]{12,}/g, '[KEY]');
// Pass 2: email addresses, on the text the key pass left behind.
text = redactEmails(text);
// Pass 3: 16-digit card sequences, word boundary on both sides.
text = text.replace(/\b(?:\d{4}[- ]?){3}\d{4}\b/g, '[CARD]');

writeFileSync('/output/' + name.slice(0, -2) + 'out', text, 'latin1');
