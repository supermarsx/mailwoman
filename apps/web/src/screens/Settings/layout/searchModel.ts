/** Fold Latin accents while keeping marks that are part of other scripts. */
export function tokens(value: string): string[] {
  return value.normalize('NFKD').toLowerCase()
    .replace(/(\p{Script=Latin})\p{M}+/gu, '$1')
    .replace(/ß/g, 'ss')
    .match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
}

interface SearchField {
  phrase: string;
  words: readonly string[];
  exact: ReadonlySet<string>;
}

function field(value: string): SearchField {
  const words = tokens(value);
  return { phrase: words.join(' '), words, exact: new Set(words) };
}

export function makeSearchFields(label: string, aliases: string, help = '', context = '') {
  return { label: field(label), aliases: field(aliases), help: field(help), context: field(context) };
}

type SearchFields = ReturnType<typeof makeSearchFields>;

const unspacedScript = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;

function termScore(value: SearchField, term: string, weight: number): number {
  if (value.exact.has(term)) return weight;
  if (term.length > 1 && value.words.some(word => word.startsWith(term))) return weight - 1;
  if (unspacedScript.test(term) && value.phrase.includes(term)) return weight - 2;
  return 0;
}

/**
 * Each term must match. A match needs at least one term in the result itself,
 * so a section-wide search cannot return every row in that section.
 */
export function settingsMatchScore(words: readonly string[], fields: SearchFields): number {
  if (!words.length) return 0;
  const phrase = words.join(' ');
  let score = 0;
  let hasDirectMatch = false;
  for (const word of words) {
    const direct = termScore(fields.label, word, 12) || termScore(fields.aliases, word, 9) || termScore(fields.help, word, 5);
    const match = direct || termScore(fields.context, word, 3);
    if (!match) return 0;
    score += match;
    hasDirectMatch ||= direct > 0;
  }
  if (!hasDirectMatch) return 0;
  if (fields.label.phrase === phrase) return score + 50;
  if (fields.label.phrase.startsWith(`${phrase} `)) return score + 35;
  if (` ${fields.label.phrase} `.includes(` ${phrase} `)) return score + 20;
  if (words.length > 1 && ` ${fields.aliases.phrase} `.includes(` ${phrase} `)) return score + 8;
  return score;
}
