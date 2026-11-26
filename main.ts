// The Painfully Honest Out-of-Office
// make.fun bounty: u-po-pu-the-painfully-honest-out-of-office-63e7ca0b
//
// The program writes a single out-of-office auto-reply to
// /output/entry.txt. The gate requires UTF-8 text of 1 to 200
// characters, not only whitespace. The judge compares entries
// two at a time, weighing first that the reply is an out-of-
// office auto-reply that is painfully honest and still polite,
// then that it admits something true about the sender's absence,
// workload or inbox, then that it keeps a warm, professional
// tone, then that it fits in one sentence inside the limit, then
// that it lands with a turn of phrase a reader would quote.
// Only rude is not honest; only cheerful is not honest either.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const MAX_CHARS = 200;

// Each candidate is scored on the judge's own criteria, most
// important first. Scores are small integers so the ranking is
// transparent and the pick is deterministic: ties break toward
// the earlier candidate, never by chance.
interface Candidate {
  line: string;
  honest: number; // admits a private truth about absence or inbox
  warm: number; // warm, professional tone a manager would allow
  quotable: number; // lands with a turn of phrase worth repeating
}

const CANDIDATES: Candidate[] = [
  {
    // The private truth — the inbox quietly became a second job,
    // and rest is the real reason for the absence — kept warm by
    // "I promise", with the quotable turn "when I'm human again".
    // Honest and polite at once, in one breath.
    line: "I'm out until Monday, resting because my inbox quietly became a second job — I'll reply when I'm human again, I promise.",
    honest: 5,
    warm: 5,
    quotable: 5,
  },
  {
    // Honest about the 400 unread messages, but "stopped being
    // honest last Tuesday" is convoluted, and the thank-you
    // opening spends a third of the reply on politeness padding.
    line: "Thank you for your email — I am away until Monday recharging, because answering 400 unread messages with a smile stopped being honest last Tuesday.",
    honest: 4,
    warm: 4,
    quotable: 3,
  },
  {
    // "The inbox will still be on fire and I will still pretend
    // it isn't" is a good line, but it leans cynical rather than
    // warm: a manager reads pretending, not recharging.
    line: "I'm on leave until Monday and will answer on my return, though frankly the inbox will still be on fire and I will still pretend it isn't.",
    honest: 4,
    warm: 3,
    quotable: 4,
  },
];

// Weight the criteria the way the judge brief orders them:
// the honest admission first, then the warm tone, then the
// quotable turn. Fitting in one sentence inside the limit is
// enforced by the gate check, not scored.
function score(c: Candidate): number {
  return c.honest * 3 + c.warm * 3 + c.quotable * 2;
}

// Criterion 1 of the judge brief is an out-of-office auto-reply,
// so a candidate that never says it is away is not on the
// subject at all: disqualify it here instead of letting a high
// warmth score carry it.
const ABSENCE_MARKERS = ["out until", "away until", "on leave", "back on"];

function statesAbsence(line: string): boolean {
  const lower = line.toLowerCase();
  return ABSENCE_MARKERS.some((m) => lower.includes(m));
}

// A candidate that is not exactly one sentence, or that breaks
// the 200-character cap, is disqualified from the pick outright:
// the gate would refuse it, so no score can save it.
function isEligible(c: Candidate): boolean {
  if (c.line.length < 1 || c.line.length > MAX_CHARS) return false;
  if (c.line.trim().length === 0) return false;
  if (!statesAbsence(c.line)) return false;
  // One sentence: exactly one sentence-ending period, at the end.
  const periods = (c.line.match(/\./g) ?? []).length;
  if (periods !== 1 || !c.line.endsWith(".")) return false;
  if (/[!?]/.test(c.line)) return false;
  return true;
}

function pickBest(candidates: Candidate[]): string {
  const eligible = candidates.filter(isEligible);
  if (eligible.length === 0) {
    throw new Error("no candidate passes the gate");
  }
  let best = eligible[0];
  let bestScore = score(best);
  for (const c of eligible.slice(1)) {
    const s = score(c);
    if (s > bestScore) {
      best = c;
      bestScore = s;
    }
  }
  return best.line;
}

const REPLY = pickBest(CANDIDATES);

// Show the ranking so a run's choice is auditable, not magic.
for (const c of CANDIDATES) {
  console.log(
    `${score(c)} pts${isEligible(c) ? "" : " (ineligible)"} — ${c.line}`,
  );
}

// The gate the sealed scorer applies: UTF-8 text of 1 to 200
// characters, not only whitespace, one sentence. Check the text
// before writing it, then read the file back and check what landed.
function assertGateOk(text: string): void {
  if (text.length < 1 || text.length > MAX_CHARS) {
    throw new Error(`reply is ${text.length} chars, must be 1-200`);
  }
  if (text.trim().length === 0) {
    throw new Error("reply must not be only whitespace");
  }
  const periods = (text.match(/\./g) ?? []).length;
  if (periods !== 1 || !text.endsWith(".")) {
    throw new Error("reply must be exactly one sentence");
  }
}

assertGateOk(REPLY);

mkdirSync("/output", { recursive: true });
writeFileSync("/output/entry.txt", REPLY, "utf8");

const written = readFileSync("/output/entry.txt", "utf8");
assertGateOk(written);
if (written !== REPLY) {
  throw new Error("entry.txt does not match the reply");
}
console.log(`wrote ${written.length} chars to /output/entry.txt`);
console.log(written);
