import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import { ReflectionChat } from "./ReflectionChat";
import type { SendMessage } from "../../server/types";

/**
 * Mock server: every message gets a short, finished reply.
 */
const makeServer = (): SendMessage => jest.fn(async (_sessionId, _text, onEvent) => {
    onEvent({ type: "delta", text: "What did you use AI for this week?" });
    onEvent({ type: "turn_end" });
});

// jsdom has no window.scrollTo; ChatLog calls it when new turns arrive.
beforeAll(() => {
    window.scrollTo = jest.fn() as unknown as typeof window.scrollTo;
});

const summaryButton = () => screen.getByRole("button", { name: "Generate summary" });

// ---------------------------------------------------------------------------
// TDD tests: written before the behavior they describe.
// ---------------------------------------------------------------------------

/**
 * TDD: the summary comes after a reflection conversation, so the button stays
 * disabled until the student has answered at least once.
 */
test("Summary button is disabled until the student has replied", async () => {
    render(<ReflectionChat sessionId="session-1" sendMessage={makeServer()} active onRequestSummary={jest.fn()} />);

    // Wait for the opening message from the agent to finish.
    await screen.findByText("What did you use AI for this week?");

    expect(summaryButton()).toBeDisabled();
});

test("publishes reflection turns as the conversation changes", async () => {
    const onConversationUpdate = jest.fn();
    render(
        <ReflectionChat
            sessionId="session-1"
            sendMessage={makeServer()}
            active
            onRequestSummary={jest.fn()}
            onConversationUpdate={onConversationUpdate}
        />,
    );
    await screen.findByText("What did you use AI for this week?");
    await waitFor(() => {
        expect(onConversationUpdate).toHaveBeenLastCalledWith([
            { role: "weflect", text: "What did you use AI for this week?" },
        ]);
    });

    fireEvent.change(screen.getByLabelText("Your turn"), { target: { value: "I used it to debug." } });
    fireEvent.click(screen.getByRole("button", { name: "Add and continue" }));

    await waitFor(() => {
        expect(onConversationUpdate).toHaveBeenLastCalledWith([
            { role: "weflect", text: "What did you use AI for this week?" },
            { role: "you", text: "I used it to debug." },
            { role: "weflect", text: "What did you use AI for this week?" },
        ]);
    });
});

/**
 * TDD: once the student has replied, the button asks for the summary.
 */
test("Summary button requests the summary after the student has replied", async () => {
    const onRequestSummary = jest.fn();
    render(<ReflectionChat sessionId="session-1" sendMessage={makeServer()} active onRequestSummary={onRequestSummary} />);
    await screen.findByText("What did you use AI for this week?");

    fireEvent.change(screen.getByLabelText("Your turn"), { target: { value: "Mostly debugging." } });
    fireEvent.click(screen.getByRole("button", { name: "Add and continue" }));
    await waitFor(() => expect(summaryButton()).toBeEnabled());

    fireEvent.click(summaryButton());

    expect(onRequestSummary).toHaveBeenCalledTimes(1);
    // The conversation is passed out for the summary, including the student's reply.
    expect(onRequestSummary.mock.calls[0][0]).toContainEqual(
        expect.objectContaining({ role: "you", text: "Mostly debugging." }));
});

/**
 * Once the summary is shown, the Generate summary button disappears.
 */
test("Summary button disappears once the summary is shown", async () => {
    render(<ReflectionChat sessionId="session-1" sendMessage={makeServer()} active onRequestSummary={jest.fn()} summaryShown />);
    await screen.findByText("What did you use AI for this week?");

    expect(screen.queryByRole("button", { name: "Generate summary" })).not.toBeInTheDocument();
});

/**
 * Once the summary is shown, the conversation is over: the student can't send or skip.
 */
test("Chat is locked once the summary is shown", async () => {
    render(<ReflectionChat sessionId="session-1" sendMessage={makeServer()} active onRequestSummary={jest.fn()} summaryShown />);
    await screen.findByText("What did you use AI for this week?");

    expect(screen.getByRole("button", { name: "Add and continue" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Skip this one" })).toBeDisabled();
});
