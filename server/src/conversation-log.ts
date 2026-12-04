// src/conversation-log.ts
//
// Persists live reflection conversations for later analysis, mirroring the
// eval harness's transcript shape (eval/transcript.ts — not imported: eval/
// is outside the server build's rootDir).
//
// Each session gets two files under logs/conversations/:
//   <YYYY-MM-DD>_<sessionId>.jsonl — append-only: a session_start header line,
//     then one line per turn (and per stream error). Appending per turn means
//     the log survives users closing the tab mid-session.
//   <YYYY-MM-DD>_<sessionId>.md    — human-readable view, rewritten per turn.
//
// Logging is on by default; set LOG_CONVERSATIONS=0 (or =false) to disable it
// globally. Students can also opt out per session on the consent screen, which
// server.ts honors by never constructing a logger. A disk failure must never
// break the chat: every file write is queued and errors are only logged to the
// console (the one synchronous call, creating the directory, is wrapped in its
// own try/catch and simply disables logging for the session).

import fs from "fs";
import path from "path";
import { ReflectionPhase, ReflectionSummary } from "./types";
import { FramingPreferences } from "./framing";

/** One recorded turn — the jsonl "turn" record minus its `type` tag. */
export interface LoggedTurn {
  role: "user" | "assistant";
  /** Marker-free text (what conversation history stores). */
  text: string;
  /** ISO timestamp. */
  at: string;
  /**
   * Phase markers emitted this turn (assistant turns only). Normally absent:
   * the production prompt no longer emits [PHASE:X] markers (see server.ts).
   */
  phases?: ReflectionPhase[];
  /** Evidence notes emitted this turn (assistant turns only). */
  evidence?: string[];
  /** Raw stream text including control markers (assistant turns only). */
  raw?: string;
  /** True if the client disconnected mid-stream; text may be partial. */
  aborted?: boolean;
  /** True for the client-seeded "I'm ready to start" opener. */
  synthetic?: boolean;
}

/** What server.ts holds per session; both methods are fire-and-forget. */
export interface ConversationLogger {
  logTurn(turn: LoggedTurn): void;
  logError(message: string): void;
}

// Overridable so hosted deployments can point at a persistent
// volume; the default repo-relative path is ephemeral there.
const LOG_DIR = process.env.LOG_DIR ?? path.join(__dirname, "..", "logs", "conversations");

// Opt-out rather than opt-in: unset means "log". Only "0" and "false" (any
// case, surrounding whitespace ignored) disable it, so a typo like "no" still
// logs — safer for the study than silently losing sessions.
function loggingEnabled(): boolean {
  const v = (process.env.LOG_CONVERSATIONS ?? "").trim().toLowerCase();
  return v !== "0" && v !== "false";
}

// Build the human-readable .md view from the full turn list. Regenerated from
// scratch on every turn (O(n²) over a session) because sessions are a few
// dozen turns and a full rewrite is simpler than keeping the file in sync.
function renderMarkdown(
  sessionId: string,
  startedAt: string,
  model: string,
  summary: ReflectionSummary,
  turns: LoggedTurn[]
): string {
  // First-seen order of phase markers. Always empty with the current prompt
  // (no phase markers), so the header line below prints "(none)".
  const phasesSeen: ReflectionPhase[] = [];
  for (const turn of turns) {
    for (const p of turn.phases ?? []) {
      if (!phasesSeen.includes(p)) phasesSeen.push(p);
    }
  }

  const L: string[] = [];
  L.push(`# WeFlect live reflection log — ${sessionId}`);
  L.push("");
  L.push(`- **Started:** ${startedAt}`);
  L.push(`- **Model:** ${model}`);
  L.push(`- **Turns:** ${turns.length}`);
  L.push(`- **Phases reached:** ${phasesSeen.join(" → ") || "(none)"}`);
  L.push("");
  L.push("---");
  L.push("");
  L.push("## Conversation");
  L.push("");

  // One block per turn. Evidence notes are indented quotes under the assistant
  // text so a reader can see what the agent cited without the markers
  // interrupting the prose.
  for (const turn of turns) {
    if (turn.role === "assistant") {
      for (const p of turn.phases ?? []) {
        L.push(`\`▸ phase: ${p.toUpperCase()}\``);
        L.push("");
      }
      L.push(`**WeFlect:** ${turn.text}${turn.aborted ? " _(cut off — user left)_" : ""}`);
      for (const e of turn.evidence ?? []) {
        L.push("");
        L.push(`  > _evidence: ${e}_`);
      }
    } else {
      L.push(`**You:**${turn.synthetic ? " _(auto-sent opener)_" : ""} ${turn.text}`);
    }
    L.push("");
  }

  // The profile is appended so each .md file is self-contained for analysis:
  // a reader can check the agent's claims against exactly what it was shown.
  L.push("---");
  L.push("");
  L.push("## Derived profile the agent was given");
  L.push("");
  L.push("```json");
  L.push(JSON.stringify(summary, null, 2));
  L.push("```");
  L.push("");

  return L.join("\n");
}

/**
 * Create a logger for one session, or null when logging is disabled.
 * Never throws — setup or write failures degrade to console errors.
 */
export function createConversationLogger(
  sessionId: string,
  summary: ReflectionSummary,
  systemPrompt: string,
  model: string,
  framing?: FramingPreferences
): ConversationLogger | null {
  if (!loggingEnabled()) return null;

  const startedAt = new Date().toISOString();
  // Date prefix (UTC, from the ISO string) keeps a directory listing sorted by
  // day; the UUID makes the name unique so no two sessions ever collide.
  const base = path.join(LOG_DIR, `${startedAt.slice(0, 10)}_${sessionId}`);
  const jsonlPath = `${base}.jsonl`;
  const mdPath = `${base}.md`;
  const turns: LoggedTurn[] = [];

  // Serialize this session's writes so lines never interleave and the .md
  // rewrite always reflects the jsonl. Errors are swallowed per-write so one
  // failure doesn't wedge the queue or the chat.
  let queue: Promise<void> = Promise.resolve();
  const enqueue = (work: () => Promise<void>): void => {
    queue = queue.then(work).catch((err) => {
      console.error("conversation-log:", err instanceof Error ? err.message : err);
    });
  };

  // One JSON object per line, appended through the queue.
  const appendLine = (record: object): void =>
    enqueue(() => fs.promises.appendFile(jsonlPath, JSON.stringify(record) + "\n", "utf8"));

  // The directory must exist before the first append is queued below;
  // synchronous so the null return (logging off for this session) is decided
  // before the caller stores the logger.
  try {
    fs.mkdirSync(LOG_DIR, { recursive: true });
  } catch (err) {
    console.error("conversation-log: cannot create log dir:", err instanceof Error ? err.message : err);
    return null;
  }

  appendLine({
    type: "session_start",
    sessionId,
    startedAt,
    model,
    reflectionSummary: summary,
    // Explicit copy of the framing choices (also embedded in systemPrompt) so
    // analysis scripts can read them without parsing prompt text.
    ...(framing ? { framing } : {}),
    systemPrompt,
  });

  // The try/catch wrappers below are belt-and-braces: enqueue already catches
  // write errors, so they only guard against a synchronous throw (e.g. a turn
  // that cannot be JSON-serialized) ever reaching the request handler.
  return {
    logTurn(turn: LoggedTurn): void {
      try {
        turns.push(turn);
        appendLine({ type: "turn", ...turn });
        enqueue(() =>
          fs.promises.writeFile(
            mdPath,
            renderMarkdown(sessionId, startedAt, model, summary, turns),
            "utf8"
          )
        );
      } catch (err) {
        console.error("conversation-log:", err instanceof Error ? err.message : err);
      }
    },
    logError(message: string): void {
      try {
        appendLine({ type: "error", at: new Date().toISOString(), message });
      } catch (err) {
        console.error("conversation-log:", err instanceof Error ? err.message : err);
      }
    },
  };
}
