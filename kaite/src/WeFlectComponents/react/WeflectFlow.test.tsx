import { render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom";
import { WeflectFlow } from "./WeflectFlow";
import type { ReflectionServer } from "../server/types";
import type { ConversationLog } from "../logic/types";
import { fireEvent } from "@testing-library/react";

/**
 * Creates a mock server for testing.
 */
const mockServer: ReflectionServer = {
    createSession: jest.fn().mockResolvedValue("test-session"),
    sendMessage: jest.fn().mockResolvedValue(undefined),
};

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
    render(<WeflectFlow server={mockServer} />);
    expect(screen.queryByRole("heading", { name: /logs display/i })).not.toBeInTheDocument();
});


/**
 * A host that already imported the log skips the import screen and starts at the redaction review.
 */
test("Starts at the redaction review when given an initial log", () => {
    render(<WeflectFlow server={mockServer} initialLog={validLog} />);
    expect(document.getElementById("s-import")).toBeNull();
    expect(document.getElementById("s-redact")).toHaveClass("active");
    expect(screen.getByRole("heading", { name: "What stays private" })).toBeInTheDocument();
});

/**
 * With no import screen to return to, Back on the redaction review hands control to the host.
 */
test("Back on the redaction review calls onExit when given an initial log", () => {
    const onExit = jest.fn();
    render(<WeflectFlow server={mockServer} initialLog={validLog} onExit={onExit} />);
    const redact = document.getElementById("s-redact") as HTMLElement;
    fireEvent.click(within(redact).getByRole("button", { name: "Back" }));
    expect(onExit).toHaveBeenCalledTimes(1);
});

/**
 * Continuing from the redaction review builds the profile and shows the dashboard.
 */
test("Continues from the redaction review to the profile dashboard", () => {
    window.scrollTo = jest.fn();
    render(<WeflectFlow server={mockServer} initialLog={validLog} />);
    fireEvent.click(screen.getByRole("button", { name: "Looks right, continue" }));
    expect(document.getElementById("s-redact")).not.toHaveClass("active");
    expect(document.getElementById("s-profile")).toHaveClass("active");
});

/**
 * Tests whether user can click "Get detailed AI usage summary" button to request the AI usage summary.
 *  This is at the end of the reflection conversation.
 */
test("Summary request button exists", () => {
    render(<WeflectFlow server={mockServer} />);
/**
 * Simulates clicking the "Get detailed AI usage summary" button.
 */
    expect(screen.getByRole("button", {name: "Get detailed AI usage summary"})).toBeInTheDocument();
});