import { termPattern, wordKey } from "../word-notes";
import { notes } from "./grade9-notes";
import papers from "./grade9-terms.json";

const noSignal = new Set(
  "a an as at be by for in of on the to with 있다 하다 되다".split(" "),
);
function keywords(text: string) {
  return new Set(
    (wordKey(text).match(/[a-z]+|[가-힣]{2,}/g) ?? [])
      .filter((term) => !noSignal.has(term))
      .map((term) =>
        term.replace(/([가-힣]{2,})(?:하다|되다|하는|한|을|를)$/, "$1"),
      ),
  );
}

const index = (Object.keys(notes) as Array<keyof typeof notes>).flatMap(
  (paper) =>
    notes[paper].map(([skill, clue, tags], index) => ({
      reference: `${paper}형 ${index + 1}번 · ${skill}`,
      clue,
      tags,
      topics: keywords(tags),
      terms: new Set(papers[paper].terms[index].split(" ")),
    })),
);

export function retrieveExamNotes(word: string, meaningKo: string) {
  const exact = termPattern(word);
  const terms = [...keywords(word)];
  const senses = [...keywords(meaningKo)].filter((s) => /[가-힣]/.test(s));
  const ranked = index
    .map((doc) => {
      // A gloss can disambiguate two otherwise identical expression matches.
      const sense = senses.filter((s) => doc.topics.has(s)).length;
      const related = terms.filter((t) => doc.topics.has(t)).length;
      const text = terms.filter((t) => doc.terms.has(t)).length;
      const score =
        Math.min(sense, 2) * 8 +
        (terms.length && exact.test(doc.tags) ? 6 : 0) +
        (terms.length ? (related * 4 + text * 2) / terms.length : 0);
      return { doc, score };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score);

  // Avoid mixing weaker matches (including the wrong sense) into the prompt.
  // With no match, tell the model to borrow only the reasoning pattern of Q1.
  const best = ranked[0]?.score;
  if (!best) {
    const { reference, clue } = index[0];
    return { styleOnly: true, notes: [{ reference, clue }] };
  }
  const matches = ranked.filter(({ score }) => score === best).slice(0, 2);
  return {
    styleOnly: false,
    notes: matches.map(({ doc: { reference, clue } }) => ({ reference, clue })),
  };
}
