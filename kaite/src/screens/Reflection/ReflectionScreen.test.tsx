import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import "@testing-library/jest-dom";
import ReflectionScreen from "./ReflectionScreen";
import { ReflectionController } from "../ReflectionSummary/ReflectionController";
import type { ConversationLog } from "../../WeFlectComponents/logic/types";
import { createReflectionHistoryStore } from "../ReflectionHistory/reflectionHistoryStore";
import { USER_GOALS_KEY } from "../GoalConfig/GoalConfigGlobals";

// Mock WeFlect server: the session starts, and every message gets one short,
// finished question back. Plain functions, so Jest's resetMocks leaves them alone.
jest.mock("../../WeFlectComponents/server/weflectServer", () => ({
    createWeflectServer: () => ({
        createSession: async () => "session-1",
        sendMessage: async (_id: string, _text: string, onEvent: (e: unknown) => void) => {
            onEvent({ type: "delta", text: "Where does AI feel most like a collaborator?" });
            onEvent({ type: "turn_end" });
        },
    }),
}));

// jsdom has no window.scrollTo; the flow and the chat call it.
beforeAll(() => {
    window.scrollTo = jest.fn() as unknown as typeof window.scrollTo;
});

/** An uploaded log with an email address in it, which the redaction review hides. */
const uploadedLog: ConversationLog = { source: "unknown", conversations: [{
    id: "test-1",
    title: "Debugging help",
    turns: [
        { role: "user", text: "Can you explain this error? Reply to jordan.smith@example.com" },
        { role: "assistant", text: "The error means the variable is undefined." },
    ],
    metadata: { userPromptCount: 1, turnCount: 2, multiTurn: false, avgUserPromptLength: 60 },
}]};

/** Clicks a button on the flow screen that is currently showing. */
function clickOnActiveScreen(name: string): void {
    const active = document.querySelector(".screen.active") as HTMLElement;
    fireEvent.click(within(active).getByRole("button", { name }));
}

/**
 * End to end: redaction review > profile > framing > reflection chat > Generate summary.
 * The summary shows both the logs and the conversation, and is built from the
 * REDACTED log, never the raw upload.
 */
test("Generate summary shows the summary of the redacted logs and the reflection conversation", async () => {
    window.localStorage.clear();
    const generateSummary = jest.spyOn(ReflectionController.prototype, "generateSummary");
    render(<ReflectionScreen screenSetter={jest.fn()} log={uploadedLog} userId="student@example.com" />);

    clickOnActiveScreen("Looks right, continue");
    clickOnActiveScreen("Continue");
    clickOnActiveScreen("Begin the reflection");

    // The chat starts with the agent's question; the student answers it.
    await screen.findByText("Where does AI feel most like a collaborator?");
    fireEvent.change(screen.getByLabelText("Your turn"), { target: { value: "When I'm debugging." } });
    fireEvent.click(screen.getByRole("button", { name: "Add and continue" }));

    const generate = await screen.findByRole("button", { name: "Generate summary" });
    await screen.findByText("When I'm debugging.");
    fireEvent.click(generate);

    // Both parts of the summary are shown, and the chat's button is gone.
    expect(await screen.findByRole("region", { name: "AI usage summary" })).toHaveTextContent("1 conversation");
    expect(screen.getByRole("region", { name: "Your reflection conversation" })).toHaveTextContent("When I'm debugging.");
    expect(screen.queryByRole("button", { name: "Generate summary" })).not.toBeInTheDocument();

    // The summary was built from the redacted log: the email address never reaches it.
    const summarizedLog = generateSummary.mock.calls[0][0];
    expect(JSON.stringify(summarizedLog)).not.toContain("jordan.smith@example.com");
    await waitFor(async () => {
        const storedReflections = await createReflectionHistoryStore(window.localStorage).list("student@example.com");
        expect(storedReflections[0].summary?.conversationCount).toBe(1);
    });
});

test("saves live reflection turns under the signed-in user", async () => {
    window.localStorage.clear();
    window.localStorage.setItem(USER_GOALS_KEY, JSON.stringify([
        { title: "Keep my own voice", description: "", created: "2026-12-01T10:00:00.000Z", updates: [] },
    ]));
    render(<ReflectionScreen screenSetter={jest.fn()} log={uploadedLog} userId="student@example.com" />);

    clickOnActiveScreen("Looks right, continue");
    clickOnActiveScreen("Continue");
    clickOnActiveScreen("Begin the reflection");
    await screen.findByText("Where does AI feel most like a collaborator?");

    fireEvent.change(screen.getByLabelText("Your turn"), { target: { value: "When I am debugging." } });
    fireEvent.click(screen.getByRole("button", { name: "Add and continue" }));
    await screen.findAllByText("Where does AI feel most like a collaborator?");

    let storedReflections = await createReflectionHistoryStore(window.localStorage).list("student@example.com");
    await waitFor(async () => {
        storedReflections = await createReflectionHistoryStore(window.localStorage).list("student@example.com");
        expect(storedReflections).toHaveLength(1);
    });
    expect(storedReflections).toHaveLength(1);
    expect(storedReflections[0].goals).toEqual(["Keep my own voice"]);
    expect(storedReflections[0].takeaways).toContain("When I am debugging.");
    expect(storedReflections[0].turns).toContainEqual({ role: "you", text: "When I am debugging." });
});
