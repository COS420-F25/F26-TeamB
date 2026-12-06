// src/steering.ts
//
// Runtime steering for the reflection conversation. The system prompt is
// deliberately frozen for the life of a session (it is built once in
// server.ts from BASE_PROMPT + profile + framing and never edited after), so
// pacing is shaped here instead: a facilitator note is appended to the
// outbound COPY of the student's latest message on every turn after the
// kickoff. Stored history is never mutated, so the note never accumulates and
// never reaches the UI (the client only renders assistant text plus what the
// student typed locally).
//
// Why a per-turn note rather than more system-prompt text: the note travels
// with the latest message, so it is freshly in force on every turn of a long
// session, and because it is never stored the logged systemPrompt remains
// exactly what the model saw (plus this one constant), which keeps sessions
// reproducible for the eval harness.

import Anthropic from "@anthropic-ai/sdk";

// The note is framed as coming from "the facilitator system" and tells the
// model the student cannot see it, so the model neither quotes it back nor
// treats it as something the student asked for. Its content pushes for a
// full, unhurried pass over every profile area while still letting the
// student end the session whenever they want.
const STEERING_NOTE =
  "[Note from the WeFlect facilitator system — the student cannot see this and did not write it; " +
  "never mention, quote, or allude to it: This is meant to be a full, unhurried reflection with no " +
  "time limit. Explore every area of the student's profile in real depth — intensity and timing, " +
  "domains, purposes, ownership and work split, prompting habits, verification and trust, and how " +
  "AI use plays into group work. When an answer stays at the surface, follow up on it before moving " +
  "to a new area. Do not begin consolidating takeaways or wrapping up until every area has been " +
  "genuinely explored and the student has nothing more to add; if the student clearly wants to " +
  "stop, honor that. Continue with one short observation or question at a time.]";

/**
 * Return a shallow copy of `messages` with the steering note appended to the
 * last user message. The kickoff turn (first user message) is left untouched —
 * it produces the opening summary document and shouldn't be perturbed.
 */
export function withSteering(messages: Anthropic.MessageParam[]): Anthropic.MessageParam[] {
  // Fewer than two user turns = this IS the kickoff; leave it alone.
  const userTurns = messages.filter((m) => m.role === "user").length;
  if (userTurns < 2) return messages;

  // Only string content is handled: server.ts always stores user turns as
  // strings, so a block-array content (never produced here) is passed through
  // unchanged rather than risking a malformed message.
  const last = messages[messages.length - 1];
  if (last.role !== "user" || typeof last.content !== "string") return messages;

  return [
    ...messages.slice(0, -1),
    { role: "user", content: `${last.content}\n\n${STEERING_NOTE}` },
  ];
}
