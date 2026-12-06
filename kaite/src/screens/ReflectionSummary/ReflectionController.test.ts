import { ReflectionController } from "./ReflectionController";
import type { ReflectionTurn } from "./ReflectionController";
import { summarize } from "./Summarize";
import type { ConversationLog } from "../../WeFlectComponents";
import { validLog } from "../../testData/validLog";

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

// ---------------------------------------------------------------------------
// Reflection conversation summary
// ---------------------------------------------------------------------------

/**
 * Mock reflection conversation: an opening summary (no question), one answered
 * question, one skipped question, and a final question left unanswered.
 */
const reflectionTurns: ReflectionTurn[] = [
    { role: "weflect", text: "## Your AI-use reflection\nHere is your usage profile." },
    { role: "weflect", text: "Coding dominates your logs. **Where does AI feel most like a collaborator?**" },
    { role: "you", text: "When I'm debugging." },
    { role: "weflect", text: "Thanks. Do you check the answers it gives you?" },
    { role: "weflect", text: "Let's move on. What would you do differently next time?" },
];

/**
 * Tests that each question is paired with the student's reply.
 */
test("Pairs a question with the student's reply", () => {
    const result = new ReflectionController().summarizeConversation(reflectionTurns);

    expect(result.exchanges[0]).toEqual({ question: "Where does AI feel most like a collaborator?", reply: "When I'm debugging." });
});

/**
 * Tests that a question followed by another agent message counts as skipped.
 */
test("Marks a question with no reply as skipped", () => {
    const result = new ReflectionController().summarizeConversation(reflectionTurns);

    expect(result.exchanges[1]).toEqual({ question: "Do you check the answers it gives you?", reply: null });
});

/**
 * Tests that the opening summary (no question) and the last unanswered question are left out.
 */
test("Leaves out the opening summary and the last unanswered question", () => {
    const result = new ReflectionController().summarizeConversation(reflectionTurns);

    expect(result.exchanges).toHaveLength(2);
});

/**
 * Tests the answered and skipped counts.
 */
test("Counts answered and skipped questions", () => {
    const result = new ReflectionController().summarizeConversation(reflectionTurns);

    expect(result.answeredCount).toBe(1);
    expect(result.skippedCount).toBe(1);
});

/**
 * Tests that an empty conversation gives an empty summary.
 */
test("Returns an empty conversation summary when there are no turns", () => {
    const result = new ReflectionController().summarizeConversation([]);

    expect(result).toEqual({ answeredCount: 0, skippedCount: 0, exchanges: [] });
});
