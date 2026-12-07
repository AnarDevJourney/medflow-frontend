import {
  HELP_SECTIONS,
  type HelpContent,
  type HelpSection,
  type HelpSectionId,
  type HelpTopicId,
} from "../topics";

// Search over the help texts of one language. Folding makes "qebul" find
// "qəbul" and "ё" match "е"; it keeps the length of the text, so a match
// found in the folded text can be highlighted in the original.
const FOLD: Record<string, string> = {
  ə: "e",
  ı: "i",
  ğ: "g",
  ş: "s",
  ç: "c",
  ö: "o",
  ü: "u",
  ё: "е",
  й: "и",
};

export function fold(text: string): string {
  let out = "";
  for (const char of text) {
    const lower = char.toLowerCase()[0] ?? char;
    out += FOLD[lower] ?? lower.normalize("NFD")[0] ?? lower;
  }
  return out;
}

// The inline markup (**bold**, [[keys]]) is not part of the searchable text
export const plain = (text: string) =>
  text.replace(/\*\*([^*]+)\*\*/g, "$1").replace(/\[\[([^\]]+)\]\]/g, "$1");

export const sectionText = (section: HelpSection) =>
  [section.intro, ...(section.steps ?? []), ...(section.points ?? []), section.note?.text]
    .filter(Boolean)
    .map((text) => plain(text as string));

export interface HelpSearchHit {
  topic: HelpTopicId;
  section?: HelpSectionId;
  sectionTitle?: string;
  snippet?: string; // plain text around the first match
  score: number;
}

const words = (query: string) => fold(query).split(/\s+/).filter(Boolean);

// Up to ~110 characters of `text` around the first word found
function snippetOf(text: string, terms: string[]): string | undefined {
  const folded = fold(text);
  const at = terms.map((t) => folded.indexOf(t)).find((i) => i >= 0);
  if (at === undefined) return undefined;
  const start = Math.max(0, at - 40);
  const end = Math.min(text.length, start + 110);
  return `${start > 0 ? "…" : ""}${text.slice(start, end).trim()}${end < text.length ? "…" : ""}`;
}

export function searchHelp(
  query: string,
  content: HelpContent,
  titles: Record<HelpTopicId, string>,
  visible: HelpTopicId[],
): HelpSearchHit[] {
  const terms = words(query);
  if (terms.length === 0) return [];
  const hits: HelpSearchHit[] = [];

  for (const id of visible) {
    const topic = content[id];
    const sections = topic.sections as Record<string, HelpSection>;
    const head = fold(`${titles[id]} ${topic.summary} ${topic.keywords ?? ""}`);
    const tips = fold((topic.tips ?? []).map(plain).join(" "));

    let best: HelpSearchHit | undefined;
    for (const sectionId of HELP_SECTIONS[id] as readonly HelpSectionId[]) {
      const section = sections[sectionId];
      const title = fold(section.title);
      const body = sectionText(section);
      const bodyFolded = fold(body.join(" "));
      // every word must be somewhere in the topic
      const all = terms.every(
        (t) =>
          head.includes(t) ||
          title.includes(t) ||
          bodyFolded.includes(t) ||
          tips.includes(t),
      );
      if (!all) continue;
      const score = terms.reduce(
        (sum, t) =>
          sum +
          (fold(titles[id]).includes(t) ? 10 : 0) +
          (title.includes(t) ? 6 : 0) +
          (head.includes(t) ? 3 : 0) +
          (bodyFolded.includes(t) ? 2 : 0),
        0,
      );
      const inSection = terms.some((t) => title.includes(t) || bodyFolded.includes(t));
      if (!best || score > best.score) {
        best = {
          topic: id,
          section: inSection ? sectionId : undefined,
          sectionTitle: inSection ? section.title : undefined,
          snippet: inSection
            ? (body.map((text) => snippetOf(text, terms)).find(Boolean) ?? undefined)
            : plain(topic.summary),
          score,
        };
      }
    }
    if (best) hits.push(best);
  }
  return hits.sort((a, b) => b.score - a.score);
}

// [start, end) ranges of the query's words inside `text`, for <mark>
export function matchRanges(text: string, query: string): [number, number][] {
  const folded = fold(text);
  const ranges: [number, number][] = [];
  for (const term of words(query)) {
    let from = 0;
    for (;;) {
      const at = folded.indexOf(term, from);
      if (at < 0) break;
      ranges.push([at, at + term.length]);
      from = at + term.length;
    }
  }
  ranges.sort((a, b) => a[0] - b[0]);
  // merge overlaps
  return ranges.reduce<[number, number][]>((out, range) => {
    const last = out[out.length - 1];
    if (last && range[0] <= last[1]) last[1] = Math.max(last[1], range[1]);
    else out.push([...range]);
    return out;
  }, []);
}
