// Plain text checks for comments: no network, no model. Step 3 of the comment pipeline, and the
// whole filter when the AI check is unavailable.
//   clean      nothing odd
//   doubtful   the AI filter decides; without it the comment is held
//   suspicious held in any case

export const NAME_MAX = 40;
export const BODY_MIN = 2;
export const BODY_MAX = 1000;

export type Verdict = { level: "clean" | "doubtful" | "suspicious"; reason: string };

/** Normalise visitor text: one Unicode form, no control or invisible characters, tidy whitespace. */
export function clean(text: string, multiline: boolean): string {
  let t = text.normalize("NFC").replace(/\r\n?/g, "\n");
  // control characters, zero-width characters and direction overrides
  t = t.replace(/[\u0000-\u0009\u000B-\u001F\u007F-\u009F​-‏‪-‮⁠-⁤﻿]/g, "");
  if (!multiline) return t.replace(/\s+/g, " ").trim();
  return t.replace(/[^\S\n]+/g, " ").replace(/ ?\n ?/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

/** Form of the body used to spot the same comment posted again. */
export const fingerprint = (body: string) => body.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

const LINK = /https?:\/\/|www\.|\b[a-z0-9-]{2,}\.(?:com|net|org|info|biz|ru|cn|xyz|top|io|co|mk|me|ly|shop|site|online|club|vip|link|click|store|app|dev|bg|rs|eu|uk|de)\b/i;
const MARKUP = /<\s*\/?\s*[a-z!][^>]*>|\[url[=\]]|\]\(\s*\S+\s*\)/i;
const EMAIL = /[^\s@]+@[^\s@]+\.[a-z]{2,}/i;
const PHONE = /(?:\+|00)?\d[\d\s().-]{8,}\d/;
const SPAM = /\b(?:casino|viagra|cialis|porn|xxx|bitcoin|crypto|forex|payday|loan|loans|seo|backlinks?|escort|betting|jackpot|whatsapp me|telegram me|buy now|click here|free money|earn money|make money|work from home|promo code|discount code)\b|казино|кладилниц|обложувалниц|брза заработ|заработи пари|кредит без|вијагра|порно/i;
const RUDE = /\b(?:fuck\w*|shit\w*|bitch\w*|asshole\w*|idiot\w*|moron\w*|retard\w*)\b|(?:^|[^\p{L}])(?:пичк\p{L}*|курв\p{L}*|кур(?:ац|от|чин\p{L}*)|педер\p{L}*|идиот\p{L}*|дебил\p{L}*|глуп(?:ак|аци|ирајте)\p{L}*|еби\p{L}*|ебам\p{L}*|серам\p{L}*|мрш\p{L}*)(?![\p{L}])/iu;
const HANDLE = /(?:^|\s)@[a-z0-9_.]{3,}/i;

export function inspect(name: string, body: string): Verdict {
  const both = `${name}\n${body}`;
  const sus = (reason: string): Verdict => ({ level: "suspicious", reason });
  const doubt = (reason: string): Verdict => ({ level: "doubtful", reason });

  if (LINK.test(both)) return sus("contains a link");
  if (MARKUP.test(both)) return sus("contains markup");
  if (EMAIL.test(both) || PHONE.test(body)) return sus("contains contact details");
  if (SPAM.test(both)) return sus("spam wording");
  if (/(.)\1{9,}/u.test(body)) return sus("a long run of one character");

  const words = fingerprint(body).split(" ").filter(Boolean);
  if (words.length >= 8) {
    const counts = new Map<string, number>();
    for (const w of words) counts.set(w, (counts.get(w) ?? 0) + 1);
    if (Math.max(...counts.values()) / words.length > 0.5) return sus("one word repeated");
  }
  const lines = body.split("\n").map((l) => l.trim()).filter((l) => l.length > 3);
  if (lines.length >= 4 && new Set(lines).size <= lines.length / 2) return sus("repeated lines");

  const letters = [...body].filter((c) => /\p{L}/u.test(c));
  const usual = letters.filter((c) => /[\p{Script=Cyrillic}\p{Script=Latin}]/u.test(c)).length;
  if (letters.length === 0 && [...body].length > 8) return doubt("no words");
  if (letters.length >= 6 && usual / letters.length < 0.7) return doubt("mostly another script");
  if (/\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Latin}|\p{Script=Cyrillic}\p{Script=Latin}\p{Script=Cyrillic}/u.test(both)) return doubt("Latin and Cyrillic mixed inside a word");
  if (RUDE.test(both)) return doubt("rude wording");
  if (HANDLE.test(both)) return doubt("mentions an account");
  if (letters.length >= 20 && letters.every((c) => c === c.toUpperCase())) return doubt("all capitals");
  const digits = [...body].filter((c) => /\d/.test(c)).length;
  if (body.length > 20 && digits / body.length > 0.3) return doubt("mostly digits");
  if (/\d{4,}/.test(name)) return doubt("digits in the name");
  if (body.length > 600) return doubt("long comment");
  return { level: "clean", reason: "" };
}
