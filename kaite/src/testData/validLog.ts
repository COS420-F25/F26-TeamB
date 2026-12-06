import type { ConversationLog } from "../WeFlectComponents/logic/types";

/**
 * Shared mock conversation log for tests, so tests don't need imported files.
 * One short conversation: a single user prompt and an assistant reply.
 */
export const validLog: ConversationLog = { source: "unknown", conversations: [{
    id: "test-1",
    title: "Learning TypeScript?",
    turns: [
        {role: "user", text: "Can you explain TypeScript?"},
        {role: "assistant", text: "TypeScript adds types to JavaScript."}
        ],
    metadata: {
        userPromptCount: 1,
        turnCount: 2,
        multiTurn: false,
        avgUserPromptLength: 27},
}]};
