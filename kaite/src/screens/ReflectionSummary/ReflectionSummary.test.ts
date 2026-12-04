import { renderSummary } from "./ReflectionSummary";
import { summarize } from "./Summarize";
import type { ConversationLog } from "../../WeFlectComponents";

/**
 * Mock conversation that mentions group work, for testing without importing files.
 */
const groupLog: ConversationLog = { source: "unknown", conversations: [{
    id: "test-1",
    title: "Group project help",
    turns: [
        {role: "user", text: "Our team is working on a group project. Can you explain recursion?"},
        {role: "assistant", text: "Recursion is when a function calls itself."}
        ],
    metadata: {
        userPromptCount: 1,
        turnCount: 2,
        multiTurn: false,
        avgUserPromptLength: 66},
}]};

// ---------------------------------------------------------------------------
// TDD tests: written before the behavior they describe.
// ---------------------------------------------------------------------------

/**
 * TDD: when the logs show group work, the rendered summary says so, so the
 * reflection can ask about shared ownership.
 */
test("Mentions collaboration when the logs show group work", () => {
    const summary = summarize(groupLog);
    expect(summary.hasCollaborationSignal).toBe(true);

    expect(renderSummary(summary)).toContain("### Collaboration");
});
