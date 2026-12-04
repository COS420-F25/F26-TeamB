// src/screens/ReflectionSummary/ReflectionController.ts
// Builds the summary from the REDACTED logs; never pass the raw upload.
// Also summarizes the reflection conversation that comes before it.

import type { ConversationLog, ReflectionSummary } from "../../WeFlectComponents";
import { summarize } from "./Summarize";

/** One turn of the reflection conversation: the student ("you") or the agent ("weflect"). */
export interface ReflectionTurn {
    role: "you" | "weflect";
    text: string;
}

/** One agent question and the student's reply; reply is null when the student skipped it. */
export interface ReflectionExchange {
    question: string;
    reply: string | null;
}

/** Summary of the reflection conversation. */
export interface ConversationSummary {
    answeredCount: number;
    skippedCount: number;
    exchanges: ReflectionExchange[];
}

/**
 * The last question in an agent message (its final sentence ending in "?"),
 * without Markdown markers. Null if the message asks nothing, e.g. the
 * opening summary.
 */
function lastQuestion(text: string): string | null {
    const questions = text.match(/[^.!?\n]*\?/g);
    if (!questions) {
        return null;
    }
    const question = questions[questions.length - 1].replace(/^[\s>#*_-]+/, "").replace(/[*_]/g, "").trim();
    return question.length > 1 ? question : null;
}

export class ReflectionController {
    public generateSummary(log: ConversationLog): ReflectionSummary {
        return summarize(log);
    }

    /**
     * Pairs each agent question with what followed it:
     *   - a student turn: answered, with their reply
     *   - another agent turn: skipped (a skip shows no student turn)
     *   - nothing (the last question when the student ended): left out
     */
    public summarizeConversation(turns: ReflectionTurn[]): ConversationSummary {
        const exchanges: ReflectionExchange[] = [];
        turns.forEach((turn, i) => {
            if (turn.role !== "weflect") {
                return;
            }
            const question = lastQuestion(turn.text);
            const next = turns[i + 1];
            if (!question || !next) {
                return;
            }
            exchanges.push({ question, reply: next.role === "you" ? next.text : null });
        });

        const answeredCount = exchanges.filter((e) => e.reply !== null).length;
        return {
            answeredCount,
            skippedCount: exchanges.length - answeredCount,
            exchanges,
        };
    }
}
