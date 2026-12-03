import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import { ReflectionSummaryView } from "./ReflectionSummaryView"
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

/**
 * Test checks for if the conversation is invalid.
 */
test("Does not display the summary when there is no log provided", async () => {
    render(<ReflectionSummaryView aiLogs={{source: 'unknown', conversations: []}} 
        generateSummary={jest.fn()} screenSetter={jest.fn()} setAILogs={jest.fn()}
    />)
    expect(screen.getByRole("button", {name: "Generate summary"})).toBeDisabled();
});

/**
 * Tests whether user can click "Get detailed AI usage summary" button to request the AI usage summary.
 *  This is at the end of the reflection conversation.
 */
test("Summary generation button is enabled when logs are provided", () => {
    render(<ReflectionSummaryView aiLogs={validLog} 
        generateSummary={jest.fn()} screenSetter={jest.fn()} setAILogs={jest.fn()}
    />);
    expect(screen.getByRole("button", {name: "Generate summary"})).toBeEnabled();
});