// src/screens/ReflectionSummary/ReflectionSummary.ts
//
// Renders a (redacted, derived) ReflectionSummary into a readable evidence
// block for the agent's system prompt. The agent cites THIS, not raw logs —
// raw chat text never reaches the server.

import type { ReflectionSummary } from "../../WeFlectComponents/logic/types/index";

// Whole-percent formatting for 0..1 shares: the model should quote "40%",
// not "0.4".
export function pct(x: number): string {
  return `${Math.round(x * 100)}%`;
}

// One decimal place for averages (e.g. prompts per conversation).
export function round(x: number): string {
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
      "keyword-based classifier. Figures are approximate: treat them as " +
      "observations to check with the student, not facts."
  );
  lines.push("");

// Intensity
  lines.push("### Usage intensity");
  lines.push(`- Conversations: ${i.conversationCount}`);
  lines.push(`- Total prompts: ${i.userPromptCount}`);
  lines.push(`- Average prompts per conversation: ${round(i.avgPromptsPerConversation)}`);
  lines.push(`- Single-prompt: ${pct(i.singleTurnRatio)}`);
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
  lines.push(`- ${s.ownership.label} (not a grade)`);
  lines.push("");

  // Collaboration: only when the logs mention group work.
  // TODO: decide whether the agent should also ask how the work was shared.
  if (s.hasCollaborationSignal) {
    lines.push("### Collaboration");
    lines.push("- Group work mentioned");
    lines.push("");
  }

// Prompting behavior
  lines.push("### Prompting");
  lines.push(`- Average prompt length: ${Math.round(s.prompting.avgUserPromptLength)}`);
  lines.push(`- Specific prompts: ${pct(s.prompting.specificityRatio)}`);
  lines.push("");

// Interaction behavior
  lines.push("### Interaction behavior");
  lines.push(`- Follow-up rate: ${pct(s.interaction.followUpRate)}`);
  lines.push(`- Revision rate: ${pct(s.interaction.revisionRate)}`);
  lines.push(`- Seeking explanation rate: ${pct(s.interaction.explanationSeekingRate)}`);
  lines.push(`- Single-prompt conversations: ${pct(s.interaction.oneShotAcceptanceRate)}`);
  lines.push("");

// Reliance
  lines.push("### Reliance hypotheses");
  lines.push(`- ${s.reliance.caveat}`);
  if (s.reliance.lowVisibleVerification) 
    lines.push("- Low visible verification");
  if (s.reliance.highRepeatedReliance) 
    lines.push("- High repeated reliance");
  if (s.reliance.limitedExplanationSeeking) 
    lines.push("- Limited explanation-seeking");
  if (s.reliance.limitedRevisionOrChallenge) 
    lines.push("- Limited revision or challenge");
  lines.push("");
  return lines.join("\n");
}