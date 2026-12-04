import { ReflectionController } from "./ReflectionController";
import { summarize } from "./Summarize";
import type { ConversationLog } from "../../WeFlectComponents";

/**
 * Mock conversation for testing without importing files.
 */
const validLog: ConversationLog = { source: "unknown", conversations: [{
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

const emptyLog: ConversationLog = { source: "unknown", conversations: [] };

/**
 * Tests that an empty log still produces a well-formed summary.
 */
test("Returns an empty summary when there are no conversations", () => {
    const result = new ReflectionController().generateSummary(emptyLog);

    expect(result.intensity.conversationCount).toBe(0);
    expect(result.domains).toEqual([]);
    expect(result.purposes).toEqual([]);
});

/**
 * Tests that ratios are 0 (not NaN) when there is nothing to divide by.
 */
test("Returns no NaN ratios for an empty log", () => {
    const result = new ReflectionController().generateSummary(emptyLog);

    expect(result.intensity.multiTurnRatio).toBe(0);
    expect(result.interaction.revisionRate).toBe(0);
    expect(result.prompting.specificityRatio).toBe(0);
    expect(Number.isNaN(result.ownership.value)).toBe(false);
});

/**
 * Tests that a conversation with content is counted in the summary.
 */
test("Returns a summary that counts each conversation", () => {
    const result = new ReflectionController().generateSummary(validLog);

    expect(result.intensity.conversationCount).toBe(1);
    expect(result.intensity.userPromptCount).toBe(1);
});

/**
 * Tests that the summary includes every section from the DCD's ReflectionSummary.
 */
test("Returns every ReflectionSummary section", () => {
    const result = new ReflectionController().generateSummary(validLog);

    expect(result).toHaveProperty("intensity");
    expect(result).toHaveProperty("domains");
    expect(result).toHaveProperty("purposes");
    expect(result).toHaveProperty("ownership");
    expect(result).toHaveProperty("prompting");
    expect(result).toHaveProperty("interaction");
    expect(result).toHaveProperty("reliance");
});

/**
 * Tests that the controller hands the log to the Summarizer unchanged.
 */
test("Returns the same summary as the Summarizer", () => {
    const result = new ReflectionController().generateSummary(validLog);

    expect(result).toEqual(summarize(validLog));
});
