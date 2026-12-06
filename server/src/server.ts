// src/server.ts
//
// Express server for WeFlect. A thin streaming proxy over the Anthropic
// Messages API (NOT Managed Agents): conversation state lives in server
// memory per session, and each user turn streams the assistant's reply back
// as Server-Sent Events. The API key stays server-side.
//
// Privacy: the client sends ONLY the derived, redacted ReflectionSummary.
// Raw text from the student's imported AI logs is never received here. (The
// student's own messages in the reflection chat do arrive, of course — they
// are the conversation — and are persisted by conversation-log.ts unless the
// student opted out.)
//
// Request flow: GET /api/access-check (gate) → POST /api/session (build the
// system prompt, remember it in memory) → POST /api/message per turn (SSE).

import "dotenv/config";
import express from "express";
import { randomUUID, timingSafeEqual } from "crypto";
import Anthropic from "@anthropic-ai/sdk";
import { buildSystemPrompt } from "./system-prompt";
import { normalizeFraming } from "./framing";
import { withSteering } from "./steering";
import { createConversationLogger, ConversationLogger } from "./conversation-log";
import { CreateSessionRequest, ReflectionPhase, StreamEvent } from "./types";
import { suggestError } from "./error-insertion";

// PORT can be set in .env. The default is 4000 because the React dev server
// (kaite/) takes 3000, and moves to 3001 when 3000 is busy. It must match the
// "proxy" entry in kaite/package.json.
const PORT = Number(process.env.PORT ?? 4000);
// Default model for the reflection agent. eval/run.ts defaults to the same id
// so the eval harness exercises the model students actually talk to.
const MODEL = process.env.MODEL ?? "claude-opus-4-8";
// Empty string = no access gate (local dev). See requireAccessCode below.
const ACCESS_CODE = process.env.ACCESS_CODE ?? "";

// Warn rather than exit: /health still works without a key, so the server
// can be started and checked while the key is being configured.
// The first /api/message will fail with a clear SDK error instead.
if (!process.env.ANTHROPIC_API_KEY) {
  console.error("Missing ANTHROPIC_API_KEY in environment. Copy .env.example to .env.");
}

// One SDK client for the process; it reads ANTHROPIC_API_KEY from the env.
const client = new Anthropic();

// Keep the process alive on stray async errors. The main source is the SDK
// stream: aborting it when a student closes the tab can reject a promise that
// nothing awaits. Logging is enough — the per-request try/catch in
// /api/message handles everything that affects a live response.
process.on("unhandledRejection", (reason) => {
  console.error("Unhandled rejection:", reason instanceof Error ? reason.message : reason);
});
process.on("uncaughtException", (err) => {
  console.error("Uncaught exception:", err.message);
});

/** Server-side state for one reflection session. */
interface Session {
  /** Fully rendered system prompt (base + profile + framing); fixed for the session. */
  systemPrompt: string;
  /** Marker-free conversation history sent back to the model on every turn. */
  messages: Anthropic.MessageParam[];
  /** Persists the reflection conversation for analysis; null when disabled. */
  log: ConversationLogger | null;
}
// In-memory only: sessions are never evicted and are lost on restart. That is
// acceptable because a session is a single sitting and the derived profile is
// small; a restart just means the student re-imports their logs.
const sessions = new Map<string, Session>();

const app = express();
// 4 MB comfortably covers the largest ReflectionSummary (per-domain bubbles
// and per-purpose rows for thousands of conversations) while still rejecting
// anything that looks like a raw log upload, which must never reach the server.
app.use(express.json({ limit: "4mb" }));

// Liveness probe. Intentionally outside the access gate so it is always reachable.
app.get("/health", (_req, res) => {
  res.send("ok");
});

// When ACCESS_CODE is set (hosted deployments), the API requires a matching
// x-access-code header so a leaked URL can't spend the Anthropic API key.
// Unset (local dev) means no gate. /health stays open.
function requireAccessCode(req: express.Request, res: express.Response, next: express.NextFunction): void {
  if (!ACCESS_CODE) {
    next();
    return;
  }
  const given = Buffer.from(String(req.header("x-access-code") ?? ""));
  const expected = Buffer.from(ACCESS_CODE);
  // timingSafeEqual throws on buffers of different lengths, so the length check
  // must come first. It leaks the code's length, which is acceptable here: the
  // gate exists to stop casual URL sharing, not a determined attacker.
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    res.status(401).json({ error: "Invalid access code" });
    return;
  }
  next();
}
app.use("/api", requireAccessCode);

// Lets the client validate the access code up front (the gate screen) without
// creating a session: the middleware above 401s a bad code before this runs.
app.get("/api/access-check", (_req, res) => {
  res.json({ ok: true });
});

// ---------------------------------------------------------------------------
// POST /api/session — start a reflection session from the derived summary
// ---------------------------------------------------------------------------
app.post("/api/session", (req, res) => {
  const body = req.body as CreateSessionRequest | undefined;
  if (!body?.reflectionSummary) {
    res.status(400).json({ error: "reflectionSummary is required" });
    return;
  }
  // Random UUIDs are the only session credential: unguessable, never persisted.
  const sessionId = randomUUID();
  // Framing is untrusted wire input: normalize clamps each level into 1–5 and
  // caps the free text before any of it reaches the system prompt. `?? undefined`
  // turns normalize's null (framing absent/invalid) into the optional-param shape.
  const framing = normalizeFraming(body.framing) ?? undefined;
  const systemPrompt = buildSystemPrompt(body.reflectionSummary, framing);
  // The user can opt out of logging on the consent screen; absent means yes
  // for older clients. LOG_CONVERSATIONS=0 still disables logging globally.
  const log =
    body.logConversation === false
      ? null
      : createConversationLogger(sessionId, body.reflectionSummary, systemPrompt, MODEL, framing);
  sessions.set(sessionId, { systemPrompt, messages: [], log });
  res.json({ sessionId });
});

// ---------------------------------------------------------------------------
// Marker extraction: pull control markers out of streamed text without
// leaking partial markers to the display.
//
// The prompt (system-prompt.ts) asks the model to emit `[EVIDENCE: ...]` on
// its own line when it cites the profile; the client reveals it under "why
// are you asking this?". The marker grammar here and the instruction text in
// BASE_PROMPT must stay in sync.
//
// NOTE: the `[PHASE:X]` alternative is dead in production. The three-phase
// scaffolding and its markers were dropped from the prompt in commit 495721d,
// and ui.ts has no handler for "phase" events. It is kept so that an old or
// eval-driven prompt that still emits phase markers is stripped from the
// display rather than shown to the student. eval/markers.ts mirrors this
// grammar for offline transcripts.
// ---------------------------------------------------------------------------
// Anchored with `^` because it is only ever tested at a `[` found by indexOf;
// eval/markers.ts uses the same body with the global flag instead.
const MARKER_RE = /^\[(PHASE:(UNDERSTAND|CONNECT|INTEGRATE)|EVIDENCE:([^\]]*))\]/i;

/**
 * Scan a stream buffer for control markers. Returns the display-safe text
 * (`out`), any complete markers as events, and the unconsumed tail (`rest`)
 * that may still be the start of a marker split across deltas.
 *
 * `flush` is true for the final call after the stream ends: nothing more is
 * coming, so any held-back `[` is emitted literally instead of waiting.
 */
function processBuffer(
  buf: string,
  flush: boolean
): { out: string; events: StreamEvent[]; rest: string } {
  let out = "";
  const events: StreamEvent[] = [];

  while (true) {
    const open = buf.indexOf("[");
    if (open === -1) {
      out += buf;
      buf = "";
      break;
    }
    out += buf.slice(0, open);
    const rest = buf.slice(open);
    const m = rest.match(MARKER_RE);
    if (m) {
      if (/^\[PHASE:/i.test(m[0])) {
        // NOTE: unreachable with the current prompt (see MARKER_RE note above).
        events.push({ type: "phase", phase: m[2].toLowerCase() as ReflectionPhase });
      } else {
        events.push({ type: "evidence", text: (m[3] ?? "").trim() });
      }
      buf = rest.slice(m[0].length);
      continue;
    }
    // Not (yet) a complete marker.
    const hasClose = rest.indexOf("]") !== -1;
    // 64 chars bounds how long an unmatched "[" can withhold text from the
    // student: a marker prefix is short, so anything longer without a "]" is
    // ordinary prose (e.g. a Markdown link or array literal). Trade-off: an
    // EVIDENCE note longer than 64 chars whose "]" arrives in a later delta is
    // emitted as literal text instead of being captured as an event.
    if (!flush && !hasClose && rest.length < 64) {
      // Could still be forming a marker — hold it back for the next delta.
      buf = rest;
      break;
    }
    // A literal "[" that isn't one of our markers: emit just that one character
    // and resume scanning right after it, so a later "[" on the same line still
    // gets a chance to match.
    out += "[";
    buf = rest.slice(1);
  }

  return { out, events, rest: buf };
}

// ---------------------------------------------------------------------------
// POST /api/message — append a user turn and stream the assistant reply (SSE)
// ---------------------------------------------------------------------------
app.post("/api/message", async (req, res) => {
    const { sessionId, text, errorFrequency } = (req.body ?? {}) as {
    sessionId?: string;
    text?: string;
    errorFrequency?: number;
  };
  const session = sessionId ? sessions.get(sessionId) : undefined;
  if (!session) {
    res.status(404).json({ error: "Unknown session" });
    return;
  }
  if (typeof text !== "string" || !text.trim()) {
    res.status(400).json({ error: "text is required" });
    return;
  }
  const frequency =
    typeof errorFrequency === "number" && Number.isFinite(errorFrequency)
      ? Math.max(0, Math.min(1, errorFrequency))
      : 0;

  const shouldInsertError = Math.random() < frequency;
  session.messages.push({ role: "user", content: text });
  session.log?.logTurn({
    role: "user",
    text,
    at: new Date().toISOString(),
    // Length 1 right after the push = the client-seeded opener (ui.ts).
    // `|| undefined` so the key is omitted from the JSON line entirely on
    // ordinary turns instead of writing `synthetic: false` everywhere.
    synthetic: session.messages.length === 1 || undefined,
  });

  res.setHeader("Content-Type", "text/event-stream");
  // no-transform matters in development: without it the React dev server's
  // proxy compresses the response and holds the whole reply back until the end.
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  // Tell reverse proxies (nginx and similar) not to buffer the SSE stream.
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders();

  // One SSE frame per event; the client parses the first `data:` line of each.
  const send = (event: StreamEvent) => res.write(`data: ${JSON.stringify(event)}\n\n`);

  // Per-turn accumulators:
  //   pending     — stream tail not yet classified (may be a partial marker)
  //   displayFull — marker-free text as shown to the student; becomes history
  //   rawFull     — verbatim stream including markers; logged for analysis only
  let pending = "";
  let displayFull = "";
  let rawFull = "";
  const turnPhases: ReflectionPhase[] = [];
  const turnEvidence: string[] = [];

  // Send an event to the client, capturing phase/evidence markers for the log.
  const emit = (event: StreamEvent): void => {
    if (event.type === "phase") turnPhases.push(event.phase);
    else if (event.type === "evidence") turnEvidence.push(event.text);
    send(event);
  };

  // Log the assistant turn exactly once, even if both the success path and
  // the abort catch path reach it.
  let assistantLogged = false;
  const logAssistantTurn = (wasAborted: boolean): void => {
    if (assistantLogged) return;
    assistantLogged = true;
    session.log?.logTurn({
      role: "assistant",
      text: displayFull.trim(),
      at: new Date().toISOString(),
      phases: turnPhases.length ? turnPhases : undefined,
      evidence: turnEvidence.length ? turnEvidence : undefined,
      raw: rawFull,
      aborted: wasAborted || undefined,
    });
  };

  // max_tokens 4096: the opening summary document is the longest turn and fits
  // comfortably; conversational turns are prompted to be short. Adaptive
  // thinking lets the model reason before the summary without a fixed budget.
  // withSteering appends the facilitator note to an outbound COPY of the last
  // user message, so session.messages itself stays clean (see steering.ts).
  const stream = client.messages.stream({
    model: MODEL,
    max_tokens: 4096,
    thinking: { type: "adaptive" },
    system: session.systemPrompt,
    messages: withSteering(session.messages),
  });

  // Detect a real client disconnect on the RESPONSE, not the request: in
  // Express 5 / modern Node the request stream's "close" fires as soon as the
  // body is fully read (express.json() reads it immediately), which would
  // falsely mark the turn aborted before the reply starts.
  let finished = false;
  let aborted = false;
  res.on("close", () => {
    if (finished) return; // normal completion already called res.end()
    aborted = true;
    stream.abort();
  });

  // Each text delta is run through the marker scanner before it reaches the
  // client, so a marker split across deltas never flashes on screen.
  stream.on("text", (delta) => {
    rawFull += delta;
    pending += delta;
    const { out, events, rest } = processBuffer(pending, false);
    pending = rest;
    for (const e of events) emit(e);
    if (out) {
      displayFull += out;
      if (!shouldInsertError) {
        send({ type: "delta", text: out });
      }
    }
  });

  try {
    await stream.finalMessage();
    // Flush any held-back tail.
    const { out, events } = processBuffer(pending, true);
    for (const e of events) emit(e);
    if (out) {
      displayFull += out;
      if (!shouldInsertError) {
        send({ type: "delta", text: out });
      }
    }
    pending = "";
    if (shouldInsertError && !aborted) {
      try {
        const suggestion = await suggestError(client, MODEL, displayFull);

        if (suggestion && !aborted) {
          const startIndex = displayFull.indexOf(suggestion.originalText);

          if (startIndex !== -1) {
            displayFull =
              displayFull.slice(0, startIndex) +
              suggestion.alteredText +
              displayFull.slice(startIndex + suggestion.originalText.length);

            send({
              type: "injected_error",
              error: {
                id: randomUUID(),
                type: "factual",
                originalText: suggestion.originalText,
                alteredText: suggestion.alteredText,
                explanation: suggestion.explanation,
                startIndex,
                endIndex: startIndex + suggestion.alteredText.length,
              },
            });
          }
        }
      } catch (err) {
        console.error("Error insertion failed:", err);
      }

      if (!aborted) {
        send({ type: "delta", text: displayFull });
      }
    }

    // Record the clean (marker-free) assistant text in history. The " "
    // fallback matters when a reply was nothing but markers: the Messages API
    // rejects an assistant turn with empty content.
    session.messages.push({ role: "assistant", content: displayFull.trim() || " " });
    logAssistantTurn(aborted);
    // If the client disconnected but the stream still completed, there is no
    // one to send turn_end to and res is already closed; skip both.
    if (!aborted) {
      finished = true;
      send({ type: "turn_end" });
      res.end();
    }
  } catch (err: unknown) {
    if (aborted) {
      // The client left mid-stream; keep whatever partial text arrived in the
      // log file. NOTE: it is NOT added to session.messages (the push above only
      // runs on the success path), so history is left with a user turn that has
      // no assistant reply. Harmless today because a disconnected tab cannot
      // send another message to this session.
      logAssistantTurn(true);
      return;
    }
    const message = err instanceof Error ? err.message : "Stream error";
    console.error("Stream error:", message);
    session.log?.logError(message);
    finished = true;
    send({ type: "error", message });
    res.end();
    // NOTE: same history gap as the abort path — the user turn stays in
    // session.messages without an assistant reply. If the client retries the
    // send, the next request carries two consecutive user turns, which the API
    // accepts but which the model may read as one long message.
  }
});

// Bind to the host-provided port; the log line is the dev's cue that the
// server is up and which model it will spend the API key on.
app.listen(PORT, () => {
  console.log(`WeFlect server listening on http://localhost:${PORT} (model: ${MODEL})`);
});
