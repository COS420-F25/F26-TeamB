import { render, screen } from "@testing-library/react";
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
 * Tests that the summary is requested from the logs as soon as the view opens.
 */
test("Sends the logs to generateSummary when the view opens", async () => {
    const generateSummary = jest.fn().mockResolvedValue(summarize(validLog));
    render(<ReflectionSummaryView aiLogs={validLog}
        generateSummary={generateSummary} screenSetter={jest.fn()} setAILogs={jest.fn()}
    />);

    await screen.findByRole("region", {name: "AI usage summary"});
    expect(generateSummary).toHaveBeenCalledTimes(1);
    expect(generateSummary).toHaveBeenCalledWith(validLog);
});

/**
 * Tests that the summary is displayed without clicking anything.
 */
test("Displays the summary when the view opens", async () => {
    const summary = summarize(validLog);
    render(<ReflectionSummaryView aiLogs={validLog}
        generateSummary={jest.fn().mockResolvedValue(summary)} screenSetter={jest.fn()} setAILogs={jest.fn()}
    />);

    const region = await screen.findByRole("region", {name: "AI usage summary"});
    expect(region).toHaveTextContent("1 conversation");
    expect(region).toHaveTextContent(summary.ownership.label);
});

/**
 * Tests that the view has no button of its own: the chat's button already generated it.
 */
test("Has no Generate summary button of its own", async () => {
    render(<ReflectionSummaryView aiLogs={validLog}
        generateSummary={jest.fn().mockResolvedValue(summarize(validLog))} screenSetter={jest.fn()} setAILogs={jest.fn()}
    />);

    await screen.findByRole("region", {name: "AI usage summary"});
    expect(screen.queryByRole("button", {name: "Generate summary"})).not.toBeInTheDocument();
});

/**
 * Tests that a loading message is shown while the summary is generating (isLoading).
 */
test("Shows a loading message while the summary generates", async () => {
    render(<ReflectionSummaryView aiLogs={validLog}
        generateSummary={jest.fn(() => new Promise<never>(() => {}))} screenSetter={jest.fn()} setAILogs={jest.fn()}
    />);

    expect(await screen.findByText("Generating summary...")).toBeInTheDocument();
});

/**
 * Tests that the error state is shown if the summary fails to generate.
 */
test("Shows an error message when the summary fails to generate", async () => {
    render(<ReflectionSummaryView aiLogs={validLog}
        generateSummary={jest.fn().mockRejectedValue(new Error("fail"))} screenSetter={jest.fn()} setAILogs={jest.fn()}
    />);

    expect(await screen.findByText("Failed to generate summary")).toBeInTheDocument();
});

/**
 * Tests that the Collaboration section only appears when the logs mention group work.
 */
test("Shows Collaboration only when group work is mentioned", async () => {
    const summary = summarize(validLog);
    const { unmount } = render(<ReflectionSummaryView aiLogs={validLog}
        generateSummary={jest.fn().mockResolvedValue({ ...summary, hasCollaborationSignal: false })}
        screenSetter={jest.fn()} setAILogs={jest.fn()}
    />);
    await screen.findByRole("region", {name: "AI usage summary"});
    expect(screen.queryByText("Group work mentioned")).not.toBeInTheDocument();
    unmount();

    render(<ReflectionSummaryView aiLogs={validLog}
        generateSummary={jest.fn().mockResolvedValue({ ...summary, hasCollaborationSignal: true })}
        screenSetter={jest.fn()} setAILogs={jest.fn()}
    />);
    expect(await screen.findByText("Group work mentioned")).toBeInTheDocument();
});
