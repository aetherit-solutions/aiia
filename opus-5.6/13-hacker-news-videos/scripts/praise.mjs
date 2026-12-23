// Decides whether the words around a link recommend the video.
// Plain pattern matching on purpose: it is easy to check and explain.
const NOUN = '(?:talks?|videos?|lectures?|presentations?|interviews?|documentar(?:y|ies)|docs?|series|explanations?|explainers?|channels?|keynotes?|overviews?|intro(?:duction)?s?|watch|demos?|speech|episodes?|films?|movies?|tutorials?|courses?|visuali[sz]ations?|animations?|rants?|breakdowns?|walkthroughs?|summar(?:y|ies)|performances?|discussions?|resources?|playlists?|shows?|conversations?|sessions?|clips?|pieces?|essays?|demonstrations?|deep dives?|debates?|recordings?|versions?|covers?|songs?|reviews?|analys[ie]s|look|stuff|work)';
const GAP = "(?:[\\s,]+[\\w'’\\-]+){0,3}?[\\s,]+";

const STRONG = [
  /\b(?:highly|strongly|thoroughly|heartily|wholeheartedly|can(?:'|’)?t|cannot|definitely|really|always) (?:recommend|suggest)/i,
  /\brecommend(?:ed)? (?:it )?(?:enough|highly)/i,
  /\bmust[- ](?:watch|see|view)\b/i,
  /\b(?:well |definitely |really |totally |absolutely |so |very much |easily )?worth (?:a |the |your |every |an? hour|it\b|(?:re-?)?watch|view|see|check|listen)/i,
  /\b(?:everyone|everybody|anyone|every (?:\w+ )?(?:programmer|developer|engineer|person|student)) (?:\w+ ){0,5}?(?:should|needs? to|must|ought to|has to) (?:\w+ )?(?:watch|see|view|listen)/i,
  new RegExp(`\\b(?:best|favou?rites?|greatest|finest)\\b${GAP}(?:\\w+ )?${NOUN}\\b`, 'i'),
  /\b(?:one of|among|is|are) (?:my|the) (?:all[- ]time )?(?:favou?rites?|best|greatest)\b/i,
  /\ball[- ]time (?:favou?rite|great|classic|best)/i,
  new RegExp(`\\b(?:excellent|amazing|fantastic|brilliant|wonderful|superb|outstanding|awesome|incredible|terrific|phenomenal|magnificent|masterful|mind[- ]?blowing|legendary|seminal|stellar|marvell?ous|captivating|spectacular|exceptional|extraordinary|unforgettable)\\b(?:${GAP}|\\s+)(?:\\w+ )?${NOUN}\\b`, 'i'),
  new RegExp(`\\b${NOUN} (?:is|was|are) (?:\\w+ )?(?:excellent|amazing|fantastic|brilliant|wonderful|superb|outstanding|awesome|incredible|terrific|phenomenal|great|mind[- ]?blowing|fascinating|gold)\\b`, 'i'),
  /\b(?:changed (?:my|the way I|how I)|eye[- ]?opening|blew my mind|opened my eyes)/i,
  /\bif you (?:haven(?:'|’)?t|have not|have never|never) (?:\w+ )?(?:seen|watched|heard)/i,
  /\b(?:do yourself a favou?r|treat yourself|you won(?:'|’)?t regret|masterpiece|masterclass|tour de force|timeless)/i,
  /\b(?:absolutely|really|just|still) (?:love|adore|loved)\b/i,
  /\bhats? off\b.*\bvideo/i,
];
const MILD = [
  /\b(?:recommend|recommended|recommendation)\b/i,
  new RegExp(`\\b(?:great|good|nice|interesting|fascinating|fun|cool|beautiful|lovely|insightful|useful|helpful|informative|classic|solid|neat|delightful|entertaining|enjoyable|hilarious|funny|excellent|clear|in-depth|thorough|detailed|impressive|famous|inspiring|thought-provoking|approachable|accessible|gentle)\\b(?:${GAP}|\\s+)${NOUN}\\b`, 'i'),
  /\b(?:I (?:love|loved|enjoyed|liked)|you(?:'d| would|'ll| will| might| may)? (?:enjoy|love|like|appreciate))\b/i,
  /\b(?:you|people|folks) should (?:\w+ )?(?:watch|see|check)/i,
  /\b(?:check out|go watch|give (?:it|this) a watch|have a look at|take a look at)\b/i,
  /\b(?:explains? (?:it|this|that|the \w+) (?:\w+ )?(?:well|better|perfectly|nicely|beautifully)|does a (?:\w+ )?(?:great|good|excellent|fantastic|wonderful|amazing|nice) job)/i,
  /\b(?:fascinating|excellent|brilliant|superb|fantastic|awesome|amazing)\b/i,
];
const AGAINST = [
  /\b(?:don(?:'|’)?t|do not|would(?:n(?:'|’)?t| not)|can(?:'|’)?t really|not) (?:\w+ )?recommend(?! (?:it |this |him |her |them )?(?:\w+ )?enough)/i,
  /\bnot worth\b/i,
  /\b(?:terrible|awful|horrible|garbage|misleading|clickbait|worst|dumb|stupid|cringe\w*) (?:\w+ )?(?:video|talk|channel|clip|presentation|documentary)/i,
  /\b(?:is this|was this|was it|is that|is it) worth\b/i,
];

/** 2 = clearly recommended, 1 = spoken well of, 0 = just linked. */
export function praise(text) {
  if (!text) return 0;
  if (AGAINST.some(r => r.test(text))) return 0;
  if (STRONG.some(r => r.test(text))) return 2;
  return MILD.some(r => r.test(text)) ? 1 : 0;
}

/** The first words in `text` that count as praise, as [start, end], or null. */
export function praiseSpan(text) {
  if (!praise(text)) return null;
  for (const list of [STRONG, MILD]) for (const r of list) {
    const m = r.exec(text);
    if (!m || m[0].length > 70) continue;
    // Finish the word the pattern stopped in ("worth watch|ing"), or take the next one ("worth a |look").
    const end = m.index + m[0].length;
    return [m.index, end + text.slice(end).match(/^[\p{L}'’]*/u)[0].length];
  }
  return null;
}
