import { fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import { ReflectionSummaryView } from "./ReflectionSummaryView"
import { summarize } from "./Summarize";
import { validLog } from "../../testData/validLog";
import type { ReflectionTurn } from "./ReflectionController";


/**
 * Tests that the summary is requested from the logs as soon as the view opens.
 */
test("Sends the logs to generateSummary when the view opens", async () => {
    const generateSummary = jest.fn().mockResolvedValue(summarize(validLog));
    render(<ReflectionSummaryView aiLogs={validLog} reflectionTurns={[]}
        generateSummary={generateSummary} screenSetter={jest.fn()}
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
    render(<ReflectionSummaryView aiLogs={validLog} reflectionTurns={[]}
        generateSummary={jest.fn().mockResolvedValue(summary)} screenSetter={jest.fn()}
    />);

    const region = await screen.findByRole("region", {name: "AI usage summary"});
    expect(region).toHaveTextContent("1 conversation");
    expect(region).toHaveTextContent(summary.ownership.label);
});

/**
 * Tests that the view has no button of its own: the chat's button already generated it.
 */
test("Has no Generate summary button of its own", async () => {
    render(<ReflectionSummaryView aiLogs={validLog} reflectionTurns={[]}
        generateSummary={jest.fn().mockResolvedValue(summarize(validLog))} screenSetter={jest.fn()}
    />);

    await screen.findByRole("region", {name: "AI usage summary"});
    expect(screen.queryByRole("button", {name: "Generate summary"})).not.toBeInTheDocument();
});

/**
 * Tests that a loading message is shown while the summary is generating (isLoading).
 */
test("Shows a loading message while the summary generates", async () => {
    render(<ReflectionSummaryView aiLogs={validLog} reflectionTurns={[]}
        generateSummary={jest.fn(() => new Promise<never>(() => {}))} screenSetter={jest.fn()}
    />);

    expect(await screen.findByText("Generating summary...")).toBeInTheDocument();
});

/**
 * Tests that the error state is shown if the summary fails to generate.
 */
test("Shows an error message when the summary fails to generate", async () => {
    render(<ReflectionSummaryView aiLogs={validLog} reflectionTurns={[]}
        generateSummary={jest.fn().mockRejectedValue(new Error("fail"))} screenSetter={jest.fn()}
    />);

    expect(await screen.findByText("Failed to generate summary")).toBeInTheDocument();
});

/**
 * Tests that "Group work mentioned" appears under Ownership and work split only when the logs mention group work.
 */
test("Mentions group work only when the logs show it", async () => {
    const summary = summarize(validLog);
    const { unmount } = render(<ReflectionSummaryView aiLogs={validLog} reflectionTurns={[]}
        generateSummary={jest.fn().mockResolvedValue({ ...summary, hasCollaborationSignal: false })}
        screenSetter={jest.fn()}
    />);
    await screen.findByRole("region", {name: "AI usage summary"});
    expect(screen.queryByText("Group work mentioned.")).not.toBeInTheDocument();
    unmount();

    render(<ReflectionSummaryView aiLogs={validLog} reflectionTurns={[]}
        generateSummary={jest.fn().mockResolvedValue({ ...summary, hasCollaborationSignal: true })}
        screenSetter={jest.fn()}
    />);
    expect(await screen.findByText("Group work mentioned.")).toBeInTheDocument();
});

/**
 * Mock reflection conversation: one answered question and one skipped question.
 */
const reflectionTurns: ReflectionTurn[] = [
    { role: "weflect", text: "Where does AI feel most like a collaborator?" },
    { role: "you", text: "When I'm debugging." },
    { role: "weflect", text: "Do you check the answers it gives you?" },
    { role: "weflect", text: "What would you do differently next time?" },
    { role: "you", text: "Ask for explanations more." },
];

/**
 * Tests that the reflection conversation is summarized: counts, each question, and the reply or "Skipped".
 */
test("Shows the reflection conversation with each question and reply", async () => {
    render(<ReflectionSummaryView aiLogs={validLog} reflectionTurns={reflectionTurns}
        generateSummary={jest.fn().mockResolvedValue(summarize(validLog))} screenSetter={jest.fn()}
    />);

    const section = await screen.findByRole("region", {name: "Your reflection conversation"});
    expect(section).toHaveTextContent("You answered 2 of 3 questions and skipped 1.");
    expect(section).toHaveTextContent("Where does AI feel most like a collaborator?");
    expect(section).toHaveTextContent("When I'm debugging.");
    expect(section).toHaveTextContent("Do you check the answers it gives you?");
    expect(section).toHaveTextContent("Skipped");
});

/**
 * Tests that the conversation section is left out when there were no questions to summarize.
 */
test("Leaves out the reflection conversation when there are no questions", async () => {
    render(<ReflectionSummaryView aiLogs={validLog} reflectionTurns={[]}
        generateSummary={jest.fn().mockResolvedValue(summarize(validLog))} screenSetter={jest.fn()}
    />);

    await screen.findByRole("region", {name: "AI usage summary"});
    expect(screen.queryByRole("region", {name: "Your reflection conversation"})).not.toBeInTheDocument();
});

/**
 * Tests that "Back to dashboard" takes the student to the main dashboard (screen 1).
 */
test("Back to dashboard goes to the main dashboard", async () => {
    const screenSetter = jest.fn();
    render(<ReflectionSummaryView aiLogs={validLog} reflectionTurns={[]}
        generateSummary={jest.fn().mockResolvedValue(summarize(validLog))} screenSetter={screenSetter}
    />);

    fireEvent.click(await screen.findByRole("button", {name: "Back to dashboard"}));

    expect(screenSetter).toHaveBeenCalledWith(1);
});

/**
 * Tests that the page scrolls to the summary once it appears (it starts below the chat, off-screen).
 */
test("Scrolls the summary into view once it appears", async () => {
    const scrollIntoView = jest.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    render(<ReflectionSummaryView aiLogs={validLog} reflectionTurns={[]}
        generateSummary={jest.fn().mockResolvedValue(summarize(validLog))} screenSetter={jest.fn()}
    />);

    await screen.findByRole("region", {name: "AI usage summary"});
    expect(scrollIntoView).toHaveBeenCalled();
});
