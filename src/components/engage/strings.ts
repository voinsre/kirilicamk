// Strings for likes, counts, comments, sharing and the moderation page, in Macedonian and English.
// Kept here (not in src/lib/i18n.ts) so the engagement layer is one self-contained folder.
// The Macedonian strings are new and should be read by a native editor.
import type { Locale } from "@/lib/i18n";

const mk = {
  like: "Ми се допаѓа",
  stat: {
    likes: ["допаѓање", "допаѓања"],
    downloads: ["преземање", "преземања"],
    comments: ["коментар", "коментари"],
  },
  comments: {
    title: "Коментари",
    empty: "Сѐ уште нема коментари. Напиши го првиот.",
    name: "Име",
    body: "Коментар",
    counter: "знаци",
    send: "Објави",
    sending: "Се испраќа",
    published: "Коментарот е објавен.",
    held: "Благодариме. Коментарот ќе се појави откако ќе го прегледаме.",
    privacy:
      "Се чуваат името и коментарот. IP-адресата не се чува, само нејзин неповратен отпечаток за заштита од злоупотреба. Коментарите минуваат автоматска проверка за спам.",
    report: "Пријави",
    reported: "Пријавено",
    reportOf: (name: string) => `Пријави го коментарот од ${name}`,
    showAll: (n: number) => `Прикажи ги сите (${n})`,
    honeypot: "Ова поле остави го празно",
    errors: {
      empty: "Напиши име и коментар.",
      invalid: "Провери ги името и коментарот: името до 40 знаци, коментарот од 2 до 1000 знаци.",
      too_fast: "Тоа беше многу брзо. Почекај неколку секунди и испрати пак.",
      expired: "Страницата беше отворена предолго. Испрати уште еднаш.",
      rate_limited: "Премногу коментари за кратко време. Обиди се подоцна.",
      bot: "Не можевме да потврдиме дека коментарот го праќа човек. Обиди се пак од обичен прелистувач.",
      rejected: "Коментарот не е примен.",
      server: "Нешто не успеа. Обиди се пак.",
    },
  },
  share: {
    label: "Сподели",
    copy: "Копирај врска",
    copied: "Врската е копирана",
    copyFailed: "Копирањето не успеа",
    native: "Повеќе начини",
    on: (network: string) => `Сподели на ${network}`,
  },
  admin: {
    title: "Модерација на коментари",
    token: "Администраторски клуч",
    signIn: "Влези",
    signOut: "Одјави се",
    wrong: "Клучот не е точен.",
    limited: "Премногу обиди. Почекај петнаесет минути.",
    notConfigured: "ADMIN_TOKEN не е поставен на серверот.",
    off: "Базата не е поврзана, па нема коментари.",
    held: "Чекаат преглед",
    recent: "Последни објавени",
    noneHeld: "Нема коментари што чекаат.",
    noneRecent: "Нема објавени коментари.",
    reason: "Причина",
    reports: "Пријави",
    approve: "Одобри",
    remove: "Избриши",
    confirmRemove: "Да се избрише коментарот?",
    failed: "Не успеа. Обиди се пак.",
    refresh: "Освежи",
  },
};

const en: typeof mk = {
  like: "Like",
  stat: {
    likes: ["like", "likes"],
    downloads: ["download", "downloads"],
    comments: ["comment", "comments"],
  },
  comments: {
    title: "Comments",
    empty: "No comments yet. Write the first one.",
    name: "Name",
    body: "Comment",
    counter: "characters",
    send: "Post",
    sending: "Sending",
    published: "Your comment is posted.",
    held: "Thank you. Your comment will appear once we have read it.",
    privacy:
      "We store your name and comment. Your IP address is not stored, only a one-way hash of it to limit abuse. Comments pass an automatic spam check.",
    report: "Report",
    reported: "Reported",
    reportOf: (name: string) => `Report the comment by ${name}`,
    showAll: (n: number) => `Show all (${n})`,
    honeypot: "Leave this field empty",
    errors: {
      empty: "Write a name and a comment.",
      invalid: "Check the name and the comment: a name of up to 40 characters, a comment of 2 to 1000 characters.",
      too_fast: "That was very quick. Wait a few seconds and send it again.",
      expired: "The page was open for too long. Send it once more.",
      rate_limited: "Too many comments in a short time. Try again later.",
      bot: "We could not confirm that a person is sending this comment. Try again from an ordinary browser.",
      rejected: "The comment was not accepted.",
      server: "Something went wrong. Try again.",
    },
  },
  share: {
    label: "Share",
    copy: "Copy link",
    copied: "Link copied",
    copyFailed: "Could not copy",
    native: "More options",
    on: (network: string) => `Share on ${network}`,
  },
  admin: {
    title: "Comment moderation",
    token: "Admin token",
    signIn: "Sign in",
    signOut: "Sign out",
    wrong: "That token is not right.",
    limited: "Too many attempts. Wait fifteen minutes.",
    notConfigured: "ADMIN_TOKEN is not set on the server.",
    off: "No database is connected, so there are no comments.",
    held: "Waiting for review",
    recent: "Recently published",
    noneHeld: "Nothing is waiting.",
    noneRecent: "No published comments.",
    reason: "Reason",
    reports: "Reports",
    approve: "Approve",
    remove: "Delete",
    confirmRemove: "Delete this comment?",
    failed: "That did not work. Try again.",
    refresh: "Refresh",
  },
};

export type EngageStrings = typeof mk;
export const engageStrings = (lang: Locale): EngageStrings => (lang === "en" ? en : mk);

// Numbers, plurals and dates are formatted here rather than with Intl: not every browser ships
// Macedonian locale data, and a Macedonian page with English month names reads as a mistake.

/** "1 коментар", "21 коментар", "5 коментари": the word that goes with a count. */
export function countWord(lang: Locale, forms: string[], n: number): string {
  const one = lang === "mk" ? n % 10 === 1 && n % 100 !== 11 : n === 1;
  return forms[one ? 0 : 1];
}

/** 12345 as "12.345" in Macedonian and "12,345" in English. */
export const formatCount = (lang: Locale, n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, lang === "mk" ? "." : ",");

const MONTHS: Record<Locale, string[]> = {
  mk: ["јануари", "февруари", "март", "април", "мај", "јуни", "јули", "август", "септември", "октомври", "ноември", "декември"],
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
};

/** "9 декември 2026" or "9 December 2026", in the visitor's time zone; with the time for the admin. */
export function formatDate(lang: Locale, iso: string, withTime = false): string {
  const d = new Date(iso);
  const date = `${d.getDate()} ${MONTHS[lang][d.getMonth()]} ${d.getFullYear()}`;
  return withTime ? `${date}, ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}` : date;
}
