import { fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import { ReflectionSummaryView } from "./ReflectionSummaryView"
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

// ---------------------------------------------------------------------------
// TDD tests: written before the behavior they describe (from the DCD).
// ---------------------------------------------------------------------------

/**
 * TDD: clicking the button passes the user's logs to generateSummary.
 */
test("Clicking Generate summary sends the logs to generateSummary", async () => {
    const generateSummary = jest.fn().mockResolvedValue(summarize(validLog));
    render(<ReflectionSummaryView aiLogs={validLog}
        generateSummary={generateSummary} screenSetter={jest.fn()} setAILogs={jest.fn()}
    />);

    fireEvent.click(screen.getByRole("button", {name: "Generate summary"}));

    expect(generateSummary).toHaveBeenCalledWith(validLog);
    // Wait for loading to finish so the state updates happen inside the test.
    expect(await screen.findByRole("button", {name: "Generate summary"})).toBeEnabled();
});

/**
 * TDD: while the summary is generating (isLoading), the button shows progress and is disabled.
 */
test("Shows a disabled Generating... button while the summary loads", async () => {
    const generateSummary = jest.fn(() => new Promise<never>(() => {}));
    render(<ReflectionSummaryView aiLogs={validLog}
        generateSummary={generateSummary} screenSetter={jest.fn()} setAILogs={jest.fn()}
    />);

    fireEvent.click(screen.getByRole("button", {name: "Generate summary"}));

    expect(await screen.findByRole("button", {name: "Generating..."})).toBeDisabled();
});

/**
 * TDD: if generateSummary fails, the error state is shown to the user.
 */
test("Shows an error message when the summary fails to generate", async () => {
    const generateSummary = jest.fn().mockRejectedValue(new Error("fail"));
    render(<ReflectionSummaryView aiLogs={validLog}
        generateSummary={generateSummary} screenSetter={jest.fn()} setAILogs={jest.fn()}
    />);

    fireEvent.click(screen.getByRole("button", {name: "Generate summary"}));

    expect(await screen.findByText("Failed to generate summary")).toBeInTheDocument();
});

/**
 * TDD: once generated, the summary is displayed with the conversation count
 * and the ownership label.
 */
test("Displays the summary after it is generated", async () => {
    const summary = summarize(validLog);
    const generateSummary = jest.fn().mockResolvedValue(summary);
    render(<ReflectionSummaryView aiLogs={validLog}
        generateSummary={generateSummary} screenSetter={jest.fn()} setAILogs={jest.fn()}
    />);

    fireEvent.click(screen.getByRole("button", {name: "Generate summary"}));

    const region = await screen.findByRole("region", {name: "AI usage summary"});
    expect(region).toHaveTextContent("Conversations: 1");
    expect(region).toHaveTextContent(summary.ownership.label);
});

/**
 * TDD: a reflection gets one summary. Once it is shown, the Generate summary
 * button is gone so a second summary of the same conversation can't be made.
 */
test("Hides the Generate summary button once the summary is shown", async () => {
    const generateSummary = jest.fn().mockResolvedValue(summarize(validLog));
    render(<ReflectionSummaryView aiLogs={validLog}
        generateSummary={generateSummary} screenSetter={jest.fn()} setAILogs={jest.fn()}
    />);

    fireEvent.click(screen.getByRole("button", {name: "Generate summary"}));

    await screen.findByRole("region", {name: "AI usage summary"});
    expect(screen.queryByRole("button", {name: "Generate summary"})).not.toBeInTheDocument();
    expect(generateSummary).toHaveBeenCalledTimes(1);
});