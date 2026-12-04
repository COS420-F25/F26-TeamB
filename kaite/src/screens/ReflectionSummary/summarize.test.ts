import { summarize } from "./Summarize";
import type { ConversationLog } from '../../WeFlectComponents';
import { validLog } from "../../testData/validLog";

/**
 * Tests summarize function for an empty conversation log.
 */
test("Returns zero conversations for an empty log", () => {
    const log: ConversationLog =
{    source: "unknown",
    conversations: [],
};
    const result = summarize(log);

    expect(result.intensity.conversationCount).toBe(0);
    expect(result.domains).toEqual([]);
    expect(result.purposes).toEqual([]);
});


/**
 * Tests that summarizing/using a mock conversation (above) will produce an 
 * expected (non-empty) summary. 
 */
test("Returns a summary for a conversation with content", () => {
    const result = summarize(validLog);
    expect(result.intensity.conversationCount).toBe(1);
})
