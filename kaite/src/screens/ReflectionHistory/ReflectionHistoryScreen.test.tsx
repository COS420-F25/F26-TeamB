import { act, fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import { createReflectionHistoryStore } from "./reflectionHistoryStore";
import type { ReflectionHistoryRecord } from "./reflectionHistoryStore";
import ReflectionHistoryScreen from "./ReflectionHistoryScreen";
import { summarize } from "../ReflectionSummary/Summarize";
import { validLog } from "../../testData/validLog";

const history: ReflectionHistoryRecord[] = [
    {
        id: "reflection-study",
        startedAt: "2026-12-02T10:00:00.000Z",
        title: "Study habits",
        goals: ["Ask AI for explanations before solutions"],
        takeaways: ["I should try debugging on my own first."],
        turns: [
            { role: "weflect", text: "What do you want to try next time?" },
            { role: "you", text: "I should try debugging on my own first." },
        ],
        summary: {
            conversationCount: summarize(validLog).intensity.conversationCount,
            promptCount: summarize(validLog).intensity.userPromptCount,
            domains: summarize(validLog).domains.map(({ label }) => label),
        },
    },
    {
        id: "reflection-writing",
        startedAt: "2026-12-01T10:00:00.000Z",
        title: "Writing process",
        goals: ["Keep my own voice in writing"],
        takeaways: ["Use AI to review structure, not write the draft."],
        turns: [
            { role: "weflect", text: "How do you use AI when writing?" },
            { role: "you", text: "I ask it to review structure." },
        ],
    },
];

async function renderHistory(records: ReflectionHistoryRecord[] = history) {
    window.localStorage.clear();
    const store = createReflectionHistoryStore(window.localStorage);
    for (const record of records) {
        await store.save("student@example.com", record);
    }

    let rendered!: ReturnType<typeof render>;
    await act(async () => {
        rendered = render(
            <ReflectionHistoryScreen
                screenSetter={jest.fn()}
                userId="student@example.com"
                historyStore={store}
            />,
        );
        await store.list("student@example.com");
    });
    return rendered;
}

test("shows saved reflections and summary details at a glance", async () => {
    await renderHistory();

    expect(await screen.findByRole("button", { name: /study habits/i })).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: /writing process/i })).toBeInTheDocument();
    expect(await screen.findByRole("region", { name: /summary at a glance/i })).toHaveTextContent(
        `${summarize(validLog).intensity.conversationCount} AI conversation`,
    );
});

test("filters reflection choices by a search term in the conversation", async () => {
    await renderHistory();

    fireEvent.change(await screen.findByRole("searchbox", { name: /search reflections/i }), {
        target: { value: "debugging" },
    });

    expect(await screen.findByRole("button", { name: /study habits/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /writing process/i })).not.toBeInTheDocument();
});

test("displays the selected reflection's goals, takeaways, and conversation", async () => {
    await renderHistory();
    fireEvent.click(await screen.findByRole("button", { name: /writing process/i }));

    expect(screen.getByRole("region", { name: /reflection goals/i })).toHaveTextContent(
        "Keep my own voice in writing",
    );
    expect(screen.getByRole("region", { name: /reflection takeaways/i })).toHaveTextContent(
        "Use AI to review structure, not write the draft.",
    );
    expect(screen.getByRole("region", { name: /reflection conversation/i })).toHaveTextContent(
        "I ask it to review structure.",
    );
});

test("explains when no previous reflections are stored", async () => {
    await renderHistory([]);

    expect(await screen.findByText(/no previous reflections yet/i)).toBeInTheDocument();
});
