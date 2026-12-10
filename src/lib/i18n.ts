// UI strings in Macedonian (default) and English. No i18n library: one dictionary per locale.
// Macedonian strings marked in comments as "new" were written for the site, not taken from the
// approved prototype, and should be read by a native editor (they are also listed in the report).

import type { FontCategory } from "./catalog";

export const locales = ["mk", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "mk";
export const isLocale = (v: string): v is Locale => (locales as readonly string[]).includes(v);

const mk = {
  langName: "Македонски",
  skip: "Прескокни до содржината", // new
  nav: { label: "Главна навигација", library: "Библиотека", check: "Проверка и поправка", learn: "Научи", motion: "Движење", checkShort: "Проверка" }, // motion, checkShort: new
  langGroup: "Јазик / Language",
  footer: {
    big: "Секоја буква на свое место.",
    licences:
      "Сите фонтови се со отворена лиценца (OFL, Apache 2.0 или Bitstream Vera). Слободни за лична и комерцијална работа.",
    about: "За проектот",
    licencesLink: "Лиценци",
    submit: "Предложи фонт",
    library: "Библиотека",
    check: "Проверка и поправка",
    learn: "Научи: водичи и азбука",
    failed: "Фонтови што не поминаа", // new
    setIn: "Сложено со Noto Serif Display и Golos Text.",
    noTracking: "Без сметки. Без следење.",
    colFonts: "Фонтови", // new
    colSite: "Проектот", // new
    colLang: "Јазик", // new
    motion: "Движење", // new
    top: "Нагоре", // new
  },
  cat: {
    serif: "Сериф",
    "sans-serif": "Сансериф",
    monospace: "Моно",
    display: "Дисплеј", // new
    cursive: "Ракописен", // new
  } as Record<FontCategory, string>,
  // shared words
  right: "Точно",
  wrong: "Погрешно",
  fixed: "Поправено",
  size: "Големина",
  sizePx: "Големина во пиксели",
  download: "Преземи",
  letters31: "31 од 31 букви",
  tested: "Проверено", // new
  home: {
    title: "Слободни фонтови за македонска кирилица", // new (meta)
    description:
      "Фонтови со отворена лиценца, проверени буква по буква за македонски: Ѓ, Ќ, Ѕ, Љ, Њ, Џ, Ј и вистинските курзивни форми. Провери и поправи свој фонт во прелистувачот.", // new (meta)
    italicKind: "Курзив",
    italicNote: "И двата реда се курзив. Првиот е со руски курзивни облици, вториот со македонски.",
    wrongNote: "Руски курзивни форми: п и т се читаат како латинични n и m.",
    fixedNote: "Истиот фонт, истиот збор. Сменета е само јазичната ознака.",
    fix: "Поправи го зборот",
    unfix: "Расипи го пак",
    rightNote: "Македонски курзивни форми: г, п и т носат црта одозгора.",
    h1: "Слободни фонтови што ја пишуваат македонската кирилица како што треба.",
    lead: "Фонтови со отворена лиценца, проверени буква по буква: Ѓ, Ќ, Ѕ, Љ, Њ, Џ и Ј, и вистинските курзивни форми. Без сметки.",
    openLibrary: "Отвори ја библиотеката",
    checkOwn: "Провери свој фонт",
    sevenTag: "Седумте букви што недостасуваат",
    sevenNote: "Руската кирилица ги нема. Многу фонтови застануваат таму.",
    printKind: "Печатни букви",
    printNote:
      "Sofia Sans ги има сите 31 букви, но македонскиот текст го црта со бугарски облици. Точните облици се во фонтот, врзани само за руски. Проверено на 9 декември 2026, верзија од Google Fonts.",
    printWrong:
      "Печатни букви со бугарски облик: т се чита како m, п како n, и како u. Личат на курзив, но ова е исправен стил.",
    printRight: "Истиот фонт, истиот збор, со печатните облици што ги користи македонскиот.",
    pathsTag: "Два патишта", // new
    pathsNote: "Земи готов фонт или провери го својот.", // new
    pathLibTitle: "Библиотека", // new
    pathLibText:
      "Секој фонт е проверен буква по буква. Пишувај со него пред да го преземеш.", // new
    pathCheckTitle: "Провери свој фонт", // new
    pathCheckText:
      "Пушти фонт и види колку е подготвен за македонски. Каде што може, поправи го. Датотеката останува на твојот уред.", // new
    featuredTag: "Од библиотеката", // new
    featuredAll: "Сите фонтови", // new
    n1Tag: "Проблемот", // new
    n1Title: "Повеќето кирилични фонтови не знаат македонски.", // new
    n1Note: "Две работи се кршат: букви што ги нема и облици од друг јазик.", // new
    n2Tag: "Библиотеката", // new
    n2Title: "Фонтови што можеш веднаш да ги користиш.", // new
    statFonts: "семејства на фонтови", // new
    statItalic: "со македонски курзив", // new
    statLetters: "букви во секој фонт", // new
    n3Tag: "Проверка", // new
    n3Title: "Провери го својот фонт во прелистувачот.", // new
    step1: "Пушти TTF или OTF датотека.", // new
    step2: "Прочитај го извештајот: букви, курзивни форми, јазична ознака.", // new
    step3: "Каде што може, преземи поправена верзија.", // new
    sampleReport: "Пример извештај", // new
    sampleFont: "Фонт со руски курзивни форми", // new
    n4Tag: "Движење", // new
    n4Title: "Кинетичка типографија, сложена на македонски.", // new
    n5Tag: "Научи", // new
    n5Title: "Што треба да знаеш за македонската кирилица.", // new
    l1: "Седумте букви и курзивните форми.", // new
    l2: "Чекор по чекор, на секој систем.", // new
    l3: "Word, InDesign, Figma, Canva и CSS.", // new
    l4: "31 буква, печатни и курзивни.", // new
  },
  motion: {
    rail: "Движење",
    railNote:
      "Пресети за кинетичка типографија, сложени на македонски. Гласај за оние што сакаш да ги прошириме.",
    name: "Црта",
    meta: "Пресет 01. Цртата се исцртува, зборовите паѓаат од неа. 1,4 с.",
    yourText: "Твој текст",
    sample: "Буквите се наши",
    replay: "Повтори",
    vote: "Гласај",
    voted: "Гласано",
    localNote: "Гласот засега се чува само во овој прелистувач.", // new
  },
  lib: {
    title: "Библиотека", // meta
    description:
      "Сите фонтови во библиотеката, секој како жив примерок. Филтрирај по стил, облик, статус, курзивно б и тежини.", // new (meta)
    rail: "Библиотека",
    railNote: "Секој ред е тестер. Напиши свој текст горе. Повлечи го лизгачот за големина.", // adapted
    h2: "Пишувај со него пред да го преземеш.",
    yourText: "Твој текст",
    sample: "Ѕидарски пејзаж: шугав билмез со чудење џвака ќофте и кељ на туѓ цех.",
    search: "Барај по име", // new
    filters: "Филтри", // new
    gStyle: "Стил", // new
    gForm: "Облик", // new
    gStatus: "Статус", // new
    gBe: "Курзивно б", // new
    gWeights: "Тежини", // new
    formUpright: "Печатни (исправени)", // new
    formItalic: "Курзив со македонски форми", // new
    statusPublished: "Како што е објавен", // new
    statusRebuilt: "Преработен за МК", // new
    beSerbian: "Српски тип", // new
    beStandard: "Стандардно", // new
    wSingle: "Една", // new
    wMultiple: "Повеќе", // new
    wVariable: "Варијабилен", // new
    clear: "Исчисти ги филтрите", // new
    empty: "Ниеден фонт не одговара на овие филтри.", // new
    emptyHint: "Тргни некој филтер или исчисти ги сите.", // new
    open: "Отвори", // new
    failedLink: "Фонтови што не поминаа", // new
    loading: "Се вчитува", // new
    factVar: "Варијабилен, {a} до {b}", // new
    factMulti: "Тежини {a} до {b}", // new
    factSingle: "Една тежина", // new
    factMkItalic: "Курзив со МК форми", // new
    hint: "Помини преку текстот: тежината го следи покажувачот.",
    sortLabel: "Подреди", // new
    sortName: "По име", // new
    sortLiked: "Најсакани", // new
    sortDownloads: "Најпреземани", // new
    sortComments: "Најкоментирани", // new
    sortNewest: "Најнови проверки", // new
    clearAll: "Исчисти сè", // new
    clearGroup: "Исчисти", // new
    done: "Готово", // new
    close: "Затвори", // new
    remove: "Отстрани", // new
    searchChip: "Име: {q}", // new
    builtTag: "Изградени букви", // new
    selected: "избрани", // new
  },
  font: {
    original: "Оригинал", // new
    basedOn: "Врз основа на", // new
    built: "{s}: буквите {l} ги изгради kirilicamk.com од буквите на самиот фонт. Не се дело на авторот на фонтот.", // new
    builtShort: "{l}: изградени од kirilicamk.com", // new
    builtTitle: "Изградени букви", // new
    and: "и",
    styles: "Стилови", // new
    stylesNote: "Секој стил што го нудиме. Лизгачите менуваат оски на варијабилните датотеки.", // new
    alphabet: "Азбука", // new
    alphabetNote: "31 буква на македонската азбука, плус ѐ и ѝ, со кодни точки.", // new
    italicForms: "Курзивни форми", // new
    italicFormsNote: "г, п и т со црта одозгора; д личи на g, со опашка надолу.", // new
    beSerbian: "Курзивно б: српски тип (како грчко δ).", // new
    beStandard: "Курзивно б: стандардно.", // new
    status: "Статус", // new
    asPublished: "Како што е објавен. Датотеките не се менувани.", // new
    rebuilt: "Преработен за македонски. Што е сменето:", // new
    excluded: "Стилови што ги нема", // new
    excludedNote: "Стилови на оригиналот што не ги нудиме, и зошто.", // new
    reasonNoMkItalic: "Нема македонски форми на г, д, п, т", // new
    reasonMissing: "Недостасуваат букви", // new
    reasonAwaitingName: "Чека ново име (заштитено име на фонтот)", // new
    source: "Извор", // new
    licence: "Лиценца", // new
    licenceText: "Текст на лиценцата", // new
    copyright: "Авторски права", // new
    rfn: "Заштитени имиња (Reserved Font Names)", // new
    downloads: "Преземања", // new
    zip: "Целото семејство (ZIP)", // new
    credit: "Сите заслуги за цртежот им припаѓаат на авторите на оригиналот.", // new
    variable: "Варијабилен", // new
    italic: "Курзив", // new
    upright: "Исправен", // new
    specimen: "Пишувај тука", // new
    axis: "Оска", // new
    italicHidden: "Курзивот на овој стил не ги покажува македонските форми на г, д, п, т, па не го прикажуваме со тие букви.", // new
    waterfall: "Големини", // new
    waterfallNote: "Истиот ред од 12 до 96 пиксели.", // new
    mkMark: "Букви што ги нема во руската кирилица", // new
    compare: "Исправен и курзив", // new
    compareNote: "Буквите чиј курзивен облик е различен во македонскиот.", // new
    dlAll: "Преземи го целото семејство", // new
    dlNote: "ZIP со сите стилови и текстот на лиценцата.", // new
  },
  failed: {
    title: "Фонтови што не поминаа", // new
    description:
      "Фонтови што ги проверивме и не се подготвени за македонски, со причините и датумот на проверката.", // new
    rail: "Не поминаа", // new
    railNote:
      "Ги објавуваме со име и датум. Фонтот може да се смени: датумот кажува кога е проверен.", // new
    h2: "Проверени, но уште не се подготвени.", // new
    none: "Засега нема фонтови на оваа листа.", // new
    reason: "Причина", // new
    source: "Извор", // new
    codes: {
      "missing-letters": "Недостасуваат букви",
      "no-macedonian-italic": "Нема македонски курзивни форми",
      "bulgarian-forms-default": "Бугарски облици по основно",
      "wrong-cursive-forms": "Погрешни курзивни форми",
      licence: "Лиценцата не дозволува",
      other: "Друго",
    } as Record<string, string>,
  },
  check: {
    title: "Проверка и поправка", // meta
    description:
      "Провери дали фонтот е подготвен за македонска кирилица и поправи го во прелистувачот. Датотеката не се праќа никаде.", // new (meta)
    rail: "Проверка",
    railNote:
      "Пушти кој било фонт и види колку е подготвен за македонски. Датотеката се чита во твојот прелистувач и останува на твојот уред.",
    drop: "Пушти фонт тука",
    dropNote: "TTF или OTF, до 20 MB. Ништо не се праќа на сервер.", // adapted
    woff2: "WOFF и WOFF2 засега не се поддржани.", // new
    choose: "Избери датотека",
    loadingEngine: "Се вчитува алатката за проверка", // new
    loadingNote:
      "Првиот пат се преземаат околу 7 MB (Python и fontTools). Потоа е побрзо.", // new
    stageRuntime: "Се вчитува Python", // new
    stageEngine: "Се вчитува fontTools", // new
    ready: "Подготвено.", // new
    checking: "Се проверува", // new
    fixing: "Се поправа", // new
    tooBig: "Датотеката е поголема од 20 MB. Пробај со еден стил на фонтот.", // new
    wrongType: "Ова не е TTF или OTF датотека.", // new
    isWoff2: "Ова е WOFF2. Засега читаме само TTF и OTF: отпакувај го во TTF и пробај пак.", // new
    isWoff: "Ова е WOFF. Засега читаме само TTF и OTF.", // new
    engineError: "Алатката не можеше да ја прочита датотеката.", // new
    report: "Извештај", // new
    lettersOf: "букви од македонската азбука",
    extra: "и ѐ ѝ", // new
    rows: {
      coverage: "Букви", // new
      italicForms: "Курзивни форми на", // new (letters appended from the report)
      mkd: "Јазична ознака MKD (locl)",
      be: "Курзивно б", // new
      naming: "Име на поправениот фонт", // new
    },
    status: {
      "not-applicable": "Не се однесува", // new
      ok: "Во ред", // new
      "fixable-auto": "Се поправа автоматски", // new
      "fixable-with-caveats": "Се поправа со забелешки", // new
      "not-fixable": "Не се поправа", // new
      info: "Информација", // new
    } as Record<string, string>,
    present: "Ги има сите", // new
    missing: "Недостасуваат", // new
    uprightStyle: "Исправен стил: курзивните форми не се проверуваат.", // new
    slantedUpright: "Накосен исправен стил: формите не треба да се менуваат.", // new
    letterRussian: "руска форма", // new
    letterMk: "македонска форма", // new
    letterKept: "не се менува", // new
    letterFrom: "од", // new
    beSerbian: "српски тип", // new
    beStandard: "стандардно", // new
    beAfter: "по поправката", // new
    nameFree: "Ќе се вика", // new
    nameReserved: "Името е заштитено, па поправениот фонт добива ново име:", // new
    verdict: {
      ok: "Подготвен е за македонски текст.", // new
      "fixable-auto": "Не е подготвен, но може да се поправи автоматски.", // new
      "fixable-with-caveats": "Не е подготвен. Може делумно да се поправи.", // new
      "not-fixable": "Не е подготвен за македонски текст.",
      "not-applicable": "Нема што да се провери.", // new
    } as Record<string, string>,
    fix: "Поправи го фонтот",
    experimental: "Експериментално", // new
    experimentalLabel:
      "Состави ги г, п и т од буквите на самиот фонт плус црта. Не е дизајнерски квалитет. Името на фонтот ќе содржи Experimental.", // new
    experimentalLetters: "Само експериментално може да се направат:", // new
    after: "По поправката", // new
    before: "Пред", // new
    afterLabel: "Потоа", // new
    previewNote: "Без јазична ознака: така го прикажуваат повеќето програми.", // new
    downloadFixed: "Преземи го поправениот фонт", // new
    changes: "Што е сменето", // new
    noChanges: "Ништо не беше потребно да се смени.", // new
    another: "Провери друг фонт", // new
    similar: "Слични фонтови од библиотеката", // new
    similarNote: "Овој фонт не може да се поправи. Пробај некој од овие, од ист вид:", // new
    similarCategory: "Вид", // new
    privacy: "Датотеката не го напушта уредот.", // new
    sampleWord: "типографија",
    chRemap: "{c}: македонската форма станува основна ({src})", // new
    chAdd: "{c}: буквата е додадена", // new
    chExperimental: "{c}: составена од буквите на фонтот плус црта (експериментално)", // new
    chLangsys: "Додадена е јазичната ознака MKD", // new
    chRename: "Ново име на семејството: {n}", // new
    chDrop: "Отстранета е табелата {t} (кеш што не може да се прошири)", // new
    chSkipped: "{c}: не можеше да се направи", // new
    extraOk: "ѐ и ѝ ги има", // new
    extraMissing: "Недостасуваат:", // new
    engineFailed: "Алатката не се вчита. Провери ја врската и освежи ја страницата.", // new
    idleTitle: "Што се проверува", // new
    idleCoverage: "Дали ги има сите 31 букви, плус ѐ и ѝ.", // new
    idleForms: "Дали курзивот ги покажува македонските облици, а не руските.", // new
    idleMkd: "Дали фонтот има македонска јазична ознака, за програмите да ги избираат точните облици.", // new
    idleNaming: "Под кое име ќе се инсталира поправениот фонт.", // new
  },
  learn: {
    title: "Научи: водичи и азбука", // meta
    description:
      "Што е различно кај македонската кирилица, како се инсталира фонт, како се поставува јазикот во Word, InDesign, Figma, Canva и CSS, и азбуката.", // new (meta)
  },
  about: { title: "За проектот", description: "Што е КирилицаМК и зошто постои." }, // new
  licences: {
    title: "Лиценци", // new
    description: "OFL и Apache 2.0, преименувани МК верзии, заштитени имиња и заслуги за оригиналите.", // new
  },
  submit: {
    title: "Предложи фонт", // new
    description: "Знаеш фонт со отворена лиценца што треба да биде тука? Пиши ни.", // new
  },
  notFound: {
    title: "Страницата не постои", // new
    h1: "Оваа страница ја нема.", // new
    text: "Можеби е преместена, или адресата е погрешно напишана.", // new
    home: "Кон почетната", // new
    library: "Кон библиотеката", // new
    or: "Или оди право на:", // new
  },
};

export type Dict = typeof mk;

const en: Dict = {
  langName: "English",
  skip: "Skip to content",
  nav: { label: "Main navigation", library: "Library", check: "Check and fix", learn: "Learn", motion: "Motion", checkShort: "Checker" },
  langGroup: "Јазик / Language",
  footer: {
    big: "Every letter in its place.",
    licences:
      "All fonts here carry an open licence (OFL, Apache 2.0 or Bitstream Vera). Free for personal and commercial work.",
    about: "About",
    licencesLink: "Licences",
    submit: "Submit a font",
    library: "Library",
    check: "Checker and Fixer",
    learn: "Learn: guides and the alphabet",
    failed: "Fonts that failed",
    setIn: "Set in Noto Serif Display and Golos Text.",
    noTracking: "No accounts. No tracking.",
    colFonts: "Fonts",
    colSite: "The project",
    colLang: "Language",
    motion: "Motion",
    top: "Back to top",
  },
  cat: { serif: "Serif", "sans-serif": "Sans", monospace: "Mono", display: "Display", cursive: "Script" },
  right: "Right",
  wrong: "Wrong",
  fixed: "Fixed",
  size: "Size",
  sizePx: "Size in pixels",
  download: "Download",
  letters31: "31 of 31 letters",
  tested: "Tested",
  home: {
    title: "Free fonts for Macedonian Cyrillic",
    description:
      "Open-licence typefaces checked letter by letter for Macedonian: Ѓ, Ќ, Ѕ, Љ, Њ, Џ, Ј and the true italic forms. Check and fix your own font in the browser.",
    italicKind: "Italic (cursive type)",
    italicNote: "Both lines are italic. The first has Russian italic shapes, the second Macedonian ones.",
    wrongNote: "Russian italic forms: п and т read as a Latin n and m.",
    fixedNote: "Same font, same word. Only the language tag changed.",
    fix: "Fix the word",
    unfix: "Break it again",
    rightNote: "Macedonian italic forms: г, п and т carry a bar on top.",
    h1: "Free fonts that write Macedonian Cyrillic the way it should be written.",
    lead: "Open-licence typefaces, checked letter by letter: Ѓ, Ќ, Ѕ, Љ, Њ, Џ and Ј, plus the true italic forms. No accounts.",
    openLibrary: "Open the library",
    checkOwn: "Check your own font",
    sevenTag: "The seven letters that go missing",
    sevenNote: "Russian Cyrillic has none of them. Many fonts stop there.",
    printKind: "Print (upright type)",
    printNote:
      "Sofia Sans has all 31 letters, yet it draws Macedonian text with Bulgarian shapes. The right shapes are in the font, wired only to Russian. Tested 9 December 2026, Google Fonts version.",
    printWrong:
      "Print letters with Bulgarian shapes: т reads as m, п as n, и as u. They look like cursive, but this is the upright style.",
    printRight: "Same font, same word, with the print shapes Macedonian uses.",
    pathsTag: "Two ways in",
    pathsNote: "Take a ready font, or check your own.",
    pathLibTitle: "Library",
    pathLibText: "Every font is checked letter by letter. Type in it before you download it.",
    pathCheckTitle: "Check your own font",
    pathCheckText:
      "Drop in a font and see how ready it is for Macedonian. Fix it where it can be fixed. The file stays on your device.",
    featuredTag: "From the library",
    featuredAll: "All fonts",
    n1Tag: "The problem",
    n1Title: "Most Cyrillic fonts do not know Macedonian.",
    n1Note: "Two things break: letters that are missing, and shapes from another language.",
    n2Tag: "The library",
    n2Title: "Fonts you can use right away.",
    statFonts: "font families",
    statItalic: "with a Macedonian italic",
    statLetters: "letters in every font",
    n3Tag: "The checker",
    n3Title: "Check your own font in the browser.",
    step1: "Drop in a TTF or OTF file.",
    step2: "Read the report: letters, italic forms, language tag.",
    step3: "Where it can be fixed, download a fixed version.",
    sampleReport: "Sample report",
    sampleFont: "A font with Russian italic forms",
    n4Tag: "Motion",
    n4Title: "Kinetic type, set in Macedonian.",
    n5Tag: "Learn",
    n5Title: "What to know about Macedonian Cyrillic.",
    l1: "The seven letters and the italic forms.",
    l2: "Step by step, on every system.",
    l3: "Word, InDesign, Figma, Canva and CSS.",
    l4: "31 letters, print and italic.",
  },
  motion: {
    rail: "Motion",
    railNote:
      "Kinetic type presets, set in Macedonian. Vote for the ones you want us to build out.",
    name: "The Bar",
    meta: "Preset 01. The bar draws, the words drop from it. 1.4 s.",
    yourText: "Your text",
    sample: "Буквите се наши",
    replay: "Replay",
    vote: "Vote",
    voted: "Voted",
    localNote: "For now your vote is kept in this browser only.",
  },
  lib: {
    title: "Library",
    description:
      "Every font in the library as a live specimen. Filter by style, form, status, italic б and weights.",
    rail: "Library",
    railNote: "Every row is a tester. Type your own text above. Drag the slider for size.",
    h2: "Type in it before you download it.",
    yourText: "Your text",
    sample: "Ѕидарски пејзаж: шугав билмез со чудење џвака ќофте и кељ на туѓ цех.",
    search: "Search by name",
    filters: "Filters",
    gStyle: "Style",
    gForm: "Form",
    gStatus: "Status",
    gBe: "Italic б",
    gWeights: "Weights",
    formUpright: "Print (upright)",
    formItalic: "Italic with Macedonian forms",
    statusPublished: "As published",
    statusRebuilt: "Rebuilt MK",
    beSerbian: "Serbian-type",
    beStandard: "Standard",
    wSingle: "Single",
    wMultiple: "Multiple",
    wVariable: "Variable",
    clear: "Clear filters",
    empty: "No font matches these filters.",
    emptyHint: "Remove a filter, or clear them all.",
    open: "Open",
    failedLink: "Fonts that failed",
    loading: "Loading",
    factVar: "Variable, {a} to {b}",
    factMulti: "Weights {a} to {b}",
    factSingle: "Single weight",
    factMkItalic: "Italic with MK forms",
    hint: "Move over the text: the weight follows the pointer.",
    sortLabel: "Sort",
    sortName: "Name",
    sortLiked: "Most liked",
    sortDownloads: "Most downloaded",
    sortComments: "Most commented",
    sortNewest: "Newest tested",
    clearAll: "Clear all",
    clearGroup: "Clear",
    done: "Done",
    close: "Close",
    remove: "Remove",
    searchChip: "Name: {q}",
    builtTag: "Built letters",
    selected: "selected",
  },
  font: {
    original: "Original",
    basedOn: "Based on",
    built: "{s}: the letters {l} were built by kirilicamk.com from the font's own letters. They are not the work of the font's designer.",
    builtShort: "{l}: built by kirilicamk.com",
    builtTitle: "Built letters",
    and: "and",
    styles: "Styles",
    stylesNote: "Every style we offer. The sliders move the axes of variable files.",
    alphabet: "Alphabet",
    alphabetNote: "The 31 letters of the Macedonian alphabet, plus ѐ and ѝ, with code points.",
    italicForms: "Italic forms",
    italicFormsNote: "г, п and т with a bar on top; д looks like a g, with a tail going down.",
    beSerbian: "Italic б: Serbian-type (like a Greek δ).",
    beStandard: "Italic б: standard.",
    status: "Status",
    asPublished: "As published. The files are untouched.",
    rebuilt: "Rebuilt for Macedonian. What was changed:",
    excluded: "Styles left out",
    excludedNote: "Styles of the original that are not offered here, and why.",
    reasonNoMkItalic: "No Macedonian forms of г, д, п, т",
    reasonMissing: "Letters missing",
    reasonAwaitingName: "Awaiting a new name (reserved font name)",
    source: "Source",
    licence: "Licence",
    licenceText: "Licence text",
    copyright: "Copyright",
    rfn: "Reserved Font Names",
    downloads: "Downloads",
    zip: "Whole family (ZIP)",
    credit: "All credit for the design belongs to the authors of the original.",
    variable: "Variable",
    italic: "Italic",
    upright: "Upright",
    specimen: "Type here",
    axis: "Axis",
    italicHidden: "This style's italic does not show the Macedonian forms of г, д, п, т, so we do not show it with those letters.",
    waterfall: "Sizes",
    waterfallNote: "The same line from 12 to 96 pixels.",
    mkMark: "Letters Russian Cyrillic lacks",
    compare: "Upright and italic",
    compareNote: "The letters whose italic shape is different in Macedonian.",
    dlAll: "Download the whole family",
    dlNote: "A ZIP with every style and the licence text.",
  },
  failed: {
    title: "Fonts that failed",
    description:
      "Fonts we tested that are not ready for Macedonian, with the reasons and the test date.",
    rail: "Failed",
    railNote: "We name them, with the date. A font can change: the date says when it was tested.",
    h2: "Tested, but not ready yet.",
    none: "No fonts on this list yet.",
    reason: "Reason",
    source: "Source",
    codes: {
      "missing-letters": "Letters missing",
      "no-macedonian-italic": "No Macedonian italic forms",
      "bulgarian-forms-default": "Bulgarian shapes by default",
      "wrong-cursive-forms": "Wrong cursive forms",
      licence: "Licence does not allow it",
      other: "Other",
    },
  },
  check: {
    title: "Check and fix",
    description:
      "Check whether a font is ready for Macedonian Cyrillic and fix it in your browser. The file is never uploaded.",
    rail: "Checker",
    railNote:
      "Drop in any font and see how ready it is for Macedonian. The file is read in your browser and stays on your device.",
    drop: "Drop a font here",
    dropNote: "TTF or OTF, up to 20 MB. Nothing is uploaded.",
    woff2: "WOFF and WOFF2 are not supported yet.",
    choose: "Choose a file",
    loadingEngine: "Loading the checker",
    loadingNote: "The first time, about 7 MB is downloaded (Python and fontTools). After that it is faster.",
    stageRuntime: "Loading Python",
    stageEngine: "Loading fontTools",
    ready: "Ready.",
    checking: "Checking",
    fixing: "Fixing",
    tooBig: "The file is larger than 20 MB. Try a single style of the font.",
    wrongType: "This is not a TTF or OTF file.",
    isWoff2: "This is a WOFF2 file. For now we read TTF and OTF only: unpack it to TTF and try again.",
    isWoff: "This is a WOFF file. For now we read TTF and OTF only.",
    engineError: "The checker could not read this file.",
    report: "Report",
    lettersOf: "letters of the Macedonian alphabet",
    extra: "and ѐ ѝ",
    rows: {
      coverage: "Letters",
      italicForms: "Italic forms of",
      mkd: "Language tag MKD (locl)",
      be: "Italic б",
      naming: "Name of the fixed font",
    },
    status: {
      "not-applicable": "Not applicable",
      ok: "OK",
      "fixable-auto": "Fixable automatically",
      "fixable-with-caveats": "Fixable with caveats",
      "not-fixable": "Not fixable",
      info: "Information",
    },
    present: "All present",
    missing: "Missing",
    uprightStyle: "Upright style: italic forms are not checked.",
    slantedUpright: "Slanted upright style: the forms do not need to change.",
    letterRussian: "Russian form",
    letterMk: "Macedonian form",
    letterKept: "left unchanged",
    letterFrom: "from",
    beSerbian: "Serbian-type",
    beStandard: "standard",
    beAfter: "after the fix",
    nameFree: "It will be called",
    nameReserved: "The name is reserved, so the fixed font gets a new one:",
    verdict: {
      ok: "Ready for Macedonian text.",
      "fixable-auto": "Not ready, but it can be fixed automatically.",
      "fixable-with-caveats": "Not ready. It can be partly fixed.",
      "not-fixable": "Not ready for Macedonian text.",
      "not-applicable": "Nothing to check.",
    },
    fix: "Fix this font",
    experimental: "Experimental",
    experimentalLabel:
      "Build г, п and т from the font's own letters plus a bar. Not design quality. The font name will include Experimental.",
    experimentalLetters: "Only the experimental mode can build:",
    after: "After the fix",
    before: "Before",
    afterLabel: "After",
    previewNote: "No language tag: this is how most apps show it.",
    downloadFixed: "Download the fixed font",
    changes: "What was changed",
    noChanges: "Nothing needed to change.",
    another: "Check another font",
    similar: "Similar fonts from the library",
    similarNote: "This font cannot be fixed. Try one of these, of the same kind:",
    similarCategory: "Kind",
    privacy: "The file does not leave your device.",
    sampleWord: "типографија",
    chRemap: "{c}: the Macedonian form is now the default ({src})",
    chAdd: "{c}: letter added",
    chExperimental: "{c}: built from the font's own letters plus a bar (experimental)",
    chLangsys: "MKD language system added",
    chRename: "New family name: {n}",
    chDrop: "Removed the {t} table (a cache that cannot be extended)",
    chSkipped: "{c}: could not be built",
    extraOk: "ѐ and ѝ present",
    extraMissing: "Missing:",
    engineFailed: "The checker did not load. Check your connection and reload the page.",
    idleTitle: "What is checked",
    idleCoverage: "Whether all 31 letters are there, plus ѐ and ѝ.",
    idleForms: "Whether the italic shows the Macedonian shapes, not the Russian ones.",
    idleMkd: "Whether the font has a Macedonian language entry, so apps pick the right shapes.",
    idleNaming: "The name the fixed font will install under.",
  },
  learn: {
    title: "Learn: guides and the alphabet",
    description:
      "What is different about Macedonian Cyrillic, how to install a font, how to set the language in Word, InDesign, Figma, Canva and CSS, and the alphabet.",
  },
  about: { title: "About", description: "What КирилицаМК is and why it exists." },
  licences: {
    title: "Licences",
    description: "OFL and Apache 2.0, renamed MK builds, Reserved Font Names and credit to the originals.",
  },
  submit: {
    title: "Submit a font",
    description: "Know an open-licence font that belongs here? Write to us.",
  },
  notFound: {
    title: "Page not found",
    h1: "This page is not here.",
    text: "It may have moved, or the address has a typo.",
    home: "Go to the home page",
    library: "Go to the library",
    or: "Or go straight to:",
  },
};

const dicts: Record<Locale, Dict> = { mk, en };
export const getDict = (lang: Locale): Dict => dicts[lang];

const MONTHS_MK = ["јануари", "февруари", "март", "април", "мај", "јуни", "јули", "август", "септември", "октомври", "ноември", "декември"];
const MONTHS_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** "2026-12-09" -> "9 декември 2026" / "9 December 2026". No Date object: deterministic on server and client. */
export function formatDate(iso: string, lang: Locale): string {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return iso;
  return `${d} ${(lang === "mk" ? MONTHS_MK : MONTHS_EN)[m - 1]} ${y}`;
}

// Style names from the catalog are English ("Bold Italic"); these are the Macedonian words (new, check).
const STYLE_WORDS_MK: Record<string, string> = {
  Regular: "Обичен", Italic: "Курзив", Bold: "Задебелен", Light: "Тенок", Thin: "Многу тенок",
  ExtraLight: "Екстра тенок", Medium: "Среден", SemiBold: "Полузадебелен", ExtraBold: "Екстра задебелен",
  Black: "Црн", Book: "Книжен", Variable: "Варијабилен",
};
/** "Bold Italic" -> "Задебелен курзив" in Macedonian; unchanged in English. */
export function styleLabel(label: string, lang: Locale): string {
  if (lang !== "mk") return label;
  return label
    .split(/\s+/)
    .map((w, i) => { const m = STYLE_WORDS_MK[w.replace(/-/g, "")] ?? w; return i ? m.toLowerCase() : m; })
    .join(" ");
}

/** Count of fonts with the right plural form. */
export function fontCount(n: number, lang: Locale): string {
  if (lang === "mk") return `${n} ${n % 10 === 1 && n % 100 !== 11 ? "фонт" : "фонтови"}`;
  return `${n} ${n === 1 ? "font" : "fonts"}`;
}

/** Path for the same page in another language: /mk/fonts -> /en/fonts. */
export function swapLocale(pathname: string, to: Locale): string {
  const parts = pathname.split("/");
  if (parts[1] && isLocale(parts[1])) parts[1] = to;
  else parts.splice(1, 0, to);
  return parts.join("/") || `/${to}`;
}

/** ["г","п","т"] -> "г, п и т" / "г, п and т". */
export function listLetters(letters: string[], lang: Locale): string {
  if (letters.length < 2) return letters.join("");
  return `${letters.slice(0, -1).join(", ")} ${lang === "mk" ? "и" : "and"} ${letters[letters.length - 1]}`;
}
