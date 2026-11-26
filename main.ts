// My Secret Logbook
// make.fun competition: u-email-baru-my-secret-logbook-cc177449
//
// What this program does: it prints exactly one line — the final entry of a
// secret logbook — and also writes that same line to entry.txt inside the
// output directory ($MAKEFUN_OUTPUT_DIR when set, otherwise /output), which
// is where the grader's sandbox collects it. A judge model reads the line
// against the rest of the field and picks the funnier one, so the whole
// entry lives or dies on this single sentence.
//
// How the joke is built:
//   - Setup: a diarist, after ten careful years, finally decides the
//     logbook itself is the security risk and must be burned tonight. That
//     is the voice of someone taking secrecy deadly seriously.
//   - Turn: mid-sentence, without pausing, he asks the logbook to ignore
//     the copies he has already made of it — three photocopies and a backup
//     drive. The secrecy was never real; only the ritual was.
//   - Last beat: the list of copies does not end on a machine. It ends on
//     "and Kevin" — a whole person who apparently also has the logbook.
//     The strongest, most damning item is saved for the final two words,
//     because that is the part the reader remembers.
//   - Every word earns its place. "Last entry" promises an ending the
//     copies immediately betray; "far too dangerous to keep" is the
//     diarist convicting himself in his own handwriting; "please ignore"
//     is the politeness of a man negotiating with his own diary.
//
// The gate the sealed scorer applies: the entry is UTF-8 text of 1 to 200
// characters, not only white space, and a single line. This program checks
// all of that itself before it prints or writes anything, and then reads
// the written file back and checks it again, so what lands on disk is what
// was validated. The grader runs the entry twice in a read-only sandbox,
// and the output has to be byte-identical both times — there is no
// randomness, no wall clock, no network and no input anywhere below.

// ---------------------------------------------------------------------------
// The logbook entry
// ---------------------------------------------------------------------------

// One line, written as the last page of a secret logbook. Counted by the
// validator below: a single line, well inside the 200-character gate, and
// it ends on its strongest beat ("and Kevin").
export const LOGBOOK_LINE =
  "Secret logbook, last entry: after ten years I've decided you're far too dangerous to keep, so tonight I'm burning you — please ignore the three photocopies, the backup drive, and Kevin.";

// ---------------------------------------------------------------------------
// The gate
// ---------------------------------------------------------------------------

// The sealed scorer's limits, restated here so the program enforces exactly
// what the competition checks: 1 to 200 characters, not only white space,
// exactly one line.
export const MIN_CHARS = 1;
export const MAX_CHARS = 200;

// Count characters the way a reader counts them: one per Unicode code
// point, so an em dash counts once, exactly as it reads.
export function countChars(text: string): number {
  return [...text].length;
}

// True when the text holds nothing a reader could read: empty, or only
// spaces, tabs and newlines.
export function isOnlyWhitespace(text: string): boolean {
  return text.trim().length === 0;
}

// True when the text is a single line: no line feed and no carriage return
// anywhere in it. (The trailing newline the printer adds is framing, not
// part of the entry.)
export function isSingleLine(text: string): boolean {
  return !/[\r\n]/.test(text);
}

// Check a candidate entry against every gate rule and return the list of
// rules it breaks; an empty list means the entry passes. Kept separate
// from the throwing wrapper so the rules themselves stay testable and the
// failure messages name the exact rule that failed.
export function gateViolations(text: string): string[] {
  const problems: string[] = [];
  const chars = countChars(text);
  if (chars < MIN_CHARS) {
    problems.push(`entry is ${chars} characters, below the ${MIN_CHARS}-character minimum`);
  }
  if (chars > MAX_CHARS) {
    problems.push(`entry is ${chars} characters, over the ${MAX_CHARS}-character maximum`);
  }
  if (isOnlyWhitespace(text)) {
    problems.push("entry is only white space");
  }
  if (!isSingleLine(text)) {
    problems.push("entry is not a single line");
  }
  return problems;
}

// Validate a candidate entry, throwing an error that names every broken
// rule when it fails. Returns the entry unchanged when it passes, so the
// caller can use the validated value directly.
export function validateEntry(text: string): string {
  const problems = gateViolations(text);
  if (problems.length > 0) {
    throw new Error(`entry fails the gate: ${problems.join("; ")}`);
  }
  return text;
}

// ---------------------------------------------------------------------------
// Output
// ---------------------------------------------------------------------------

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

// Where the entry file goes. The grader's sandbox provides /output and
// points MAKEFUN_OUTPUT_DIR at it; a local test run points the variable at
// a scratch folder instead, so the same code path is exercised without
// touching the real output location.
export const DEFAULT_OUTPUT_DIR = "/output";
export const ENTRY_FILENAME = "entry.txt";

export function outputDir(): string {
  return process.env.MAKEFUN_OUTPUT_DIR ?? DEFAULT_OUTPUT_DIR;
}

export function entryPath(dir: string = outputDir()): string {
  return join(dir, ENTRY_FILENAME);
}

// Write the validated entry to disk as UTF-8 with a single trailing
// newline, then read it back and validate the bytes that actually landed,
// so a short write or an encoding surprise fails loudly here instead of
// quietly in front of the judge.
export function writeEntry(line: string, dir: string = outputDir()): string {
  const path = entryPath(dir);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, line + "\n", "utf8");
  const onDisk = readFileSync(path, "utf8").replace(/\n$/, "");
  validateEntry(onDisk);
  if (onDisk !== line) {
    throw new Error("entry on disk differs from the validated line");
  }
  return path;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

// Build the entry, gate-check it, write it to the output file, and print
// it to stdout — one line, the same bytes on every run.
export function main(): void {
  const line = validateEntry(LOGBOOK_LINE);
  writeEntry(line);
  console.log(line);
}

main();
