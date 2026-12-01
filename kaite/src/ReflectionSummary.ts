// src/reflection.ts
//
// Renders a (redacted, derived) ReflectionSummary into a readable evidence
// block for the agent's system prompt. The agent cites THIS, not raw logs —
// raw chat text never reaches the server.

import { ReflectionSummary } from "./types";

// Whole-percent formatting for 0..1 shares: the model should quote "40%",
// not "0.4".
function pct(x: number): string {
  return `${Math.round(x * 100)}%`;
}

// One decimal place for averages (e.g. prompts per conversation).
function round(x: number): string {
  return (Math.round(x * 10) / 10).toString();
}

/**
 * Render the profile as a Markdown section for the system prompt. Called by
 * buildSystemPrompt (system-prompt.ts) and, for parity, by the eval harness.
 * Only aggregate numbers and labels are emitted: domain example titles are
 * deliberately left out so no title text reaches the model.
 */
export function renderSummary(s: ReflectionSummary): string {
  const i = s.intensity;
  const lines: string[] = [];

  // Opens with the "approximate, keyword-based" caveat so every figure below
  // is read as an observation to check with the student, not a fact.
  lines.push("## The student's AI-use profile (derived from their own logs)");
  lines.push("");
  lines.push(
    "Everything below was computed from the student's submitted AI logs by a " +
      "" +
      "."
  );

// Intensity
  lines.push("### Use intensity");
  lines.push(`- Conversations: ${i.conversationCount}`);
  lines.push(`- Total prompts: ${i.userPromptCount}`);
  lines.push(`- Average promptsn: ${round(i.avgPromptsPerConversation)}`);
  lines.push(`- Single-prompt: ${pct(i.singleTurnRatio)};
  lines.push(`- Multi-turn: ${pct(i.multiTurnRatio)}`);
  
  if (i.firstDate && i.lastDate) {
    lines.push(`- Date range: ${i.firstDate.slice(0, 10)} to ${i.lastDate.slice(0, 10)}`);
  }
    lines.push("");

// Domains
lines.push("### Domains");
 if (s.domains.length) {
    for (const d of s.domains) {
      lines.push(`- ${d.label}: ${d.count} (${pct(d.share)})`);
    }
  lines.push("");

 // Purposes
  lines.push("### Purposes");
  for (const p of s.purposes) {
    lines.push(`- ${p.label}: ${pct(p.share)}`);
  }
  lines.push("");

  // Ownership
  lines.push("### Ownership");
  lines.push(`- ${p.ownership.label} (not a grade)`);
  lines.push("");

// Reliance — explicitly hypotheses. The caveat string from the summarizer is
  // printed first so the flags can never be read without it.
  lines.push("### Reliance hypotheses");
  lines.push(`- ${s.reliance.caveat}`);
  const flags: string[] = [];
  if (s.reliance.lowVisibleVerification) flags.push("low visible verification");
  if (s.reliance.highRepeatedReliance) flags.push("high repeated reliance");
  if (s.reliance.limitedExplanationSeeking) flags.push("limited explanation-seeking");
  if (s.reliance.limitedRevisionOrChallenge) flags.push("limited revision/challenge");
  if (flags.length) {
    lines.push(`- Possible patterns to gently explore: ${flags.join(", ")}.`);
  } else {
    lines.push("- No strong reliance patterns stood out in the visible logs.");
  }
  lines.push("");

  return lines.join("\n");
}