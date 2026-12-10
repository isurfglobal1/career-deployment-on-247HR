// All job content is plain text. Anything that looks like markup is removed on the way in, and
// the frontend renders it as text (React escapes it) as a second line of defence.

const TAGS = /<\/?[a-z!][^>]*>/gi;
// Control characters, zero-width / bidi override characters.
const INVISIBLE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F​-‏‪-‮⁦-⁩﻿]/g;

/** Single-line text: no tags, no control chars, whitespace collapsed. */
export function cleanText(value) {
  return String(value)
    .normalize("NFC")
    .replace(INVISIBLE, "")
    .replace(TAGS, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Multi-line text: like cleanText but keeps (at most two consecutive) line breaks. */
export function cleanMultiline(value) {
  return String(value)
    .normalize("NFC")
    .replace(/\r\n?/g, "\n")
    .replace(INVISIBLE, "")
    .replace(TAGS, "")
    .replace(/[ \t]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export const slugify = (text) =>
  String(text)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
