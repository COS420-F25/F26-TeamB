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
      "keyword-based parser. It is approximate and may misclassify some " +
      "conversations. Present it as observations to check, never as fact."
  );
  lines.push("");

  // Intensity & timing
  lines.push("### Use intensity and timing");
  lines.push(`- Conversations: ${i.conversationCount}`);
  lines.push(`- Total user prompts: ${i.userPromptCount}`);
  lines.push(`- Average prompts per conversation: ${round(i.avgPromptsPerConversation)}`);
  lines.push(`- Single-prompt conversations: ${pct(i.singleTurnRatio)}; back-and-forth: ${pct(i.multiTurnRatio)}`);
  // Day precision only (YYYY-MM-DD): times of day add nothing for reflection
  // and would be one more quasi-identifier in the prompt.
  if (i.firstDate && i.lastDate) {
    lines.push(`- Date range: ${i.firstDate.slice(0, 10)} to ${i.lastDate.slice(0, 10)}`);
  }
  lines.push("");

  // Domains
  lines.push("### Where AI shows up (by domain)");
  if (s.domains.length) {
    for (const d of s.domains) {
      lines.push(`- ${d.label}: ${d.count} (${pct(d.share)})`);
    }
  } else {
    lines.push("- No conversations classified.");
  }
  lines.push("");

  // Purpose — shares only, no counts: the classification is coarse enough
  // that a percentage is the honest level of precision.
  lines.push("### Why the conversations happened (purpose)");
  for (const p of s.purposes) {
    lines.push(`- ${p.label}: ${pct(p.share)}`);
  }
  lines.push("");

  // Ownership
  lines.push("### Work split / ownership signal");
  lines.push(
    `- Overall signal: ${s.ownership.label} (a reflection cue on an AI-led ... clearly-you scale, NOT a grade).`
  );
  lines.push("");

  // Prompting & interaction
  lines.push("### Prompting and interaction behavior");
  lines.push(`- Average user prompt length: ${Math.round(s.prompting.avgUserPromptLength)} characters`);
  lines.push(`- Prompts that look specific/context-rich: ${pct(s.prompting.specificityRatio)}`);
  lines.push(`- Conversations with follow-up after the first answer: ${pct(s.interaction.followUpRate)}`);
  lines.push(`- Conversations where the student revised or pushed back: ${pct(s.interaction.revisionRate)}`);
  lines.push(`- Conversations where the student asked for an explanation: ${pct(s.interaction.explanationSeekingRate)}`);
  lines.push(`- Conversations accepted in one shot (single prompt): ${pct(s.interaction.oneShotAcceptanceRate)}`);
  lines.push("");

  // Reliance — explicitly hypotheses. The caveat string from the summarizer is
  // printed first so the flags can never be read without it.
  lines.push("### Trust / verification / reliance — HYPOTHESES ONLY");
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

  // Collaboration. The text still says "In the Connect phase": it predates
  // the removal of the three-phase prompt (see system-prompt.ts). The model
  // reads it as "when you get to collaboration", so it is left as is.
  lines.push("### Collaboration signal");
  lines.push(
    s.hasCollaborationSignal
      ? "- The logs contain group/team/collaboration content. In the Connect phase, draw on that evidence directly."
      : "- The logs contain little or no explicit collaboration content. In the Connect phase, ask about group work in general terms and invite the student to make the connections themselves."
  );

  return lines.join("\n");
}
