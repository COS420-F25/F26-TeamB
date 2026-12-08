import { createReflectionHistoryStore } from "./reflectionHistoryStore";
import type { ReflectionHistoryRecord } from "./reflectionHistoryStore";

const firstReflection: ReflectionHistoryRecord = {
    id: "reflection-1",
    startedAt: "2026-12-01T10:00:00.000Z",
    title: "Debugging reflection",
    goals: [],
    takeaways: [],
    turns: [{ role: "you", text: "I used AI to understand an error." }],
};

beforeEach(() => {
    window.localStorage.clear();
});

test("stores reflection turns for the signed-in account", async () => {
    const store = createReflectionHistoryStore(window.localStorage);

    await store.save("student@example.com", firstReflection);

    expect(await store.list("student@example.com")).toEqual([firstReflection]);
});

test("keeps reflection histories isolated between accounts", async () => {
    const store = createReflectionHistoryStore(window.localStorage);
    await store.save("student-one@example.com", firstReflection);

    expect(await store.list("student-two@example.com")).toEqual([]);
});

test("updates a reflection as more turns are added instead of duplicating it", async () => {
    const store = createReflectionHistoryStore(window.localStorage);
    const updatedReflection: ReflectionHistoryRecord = {
        ...firstReflection,
        turns: [
            ...firstReflection.turns,
            { role: "weflect", text: "What will you try next time?" },
        ],
    };

    await store.save("student@example.com", firstReflection);
    await store.save("student@example.com", updatedReflection);

    expect(await store.list("student@example.com")).toEqual([updatedReflection]);
});

test("lists the most recently started reflection first", async () => {
    const store = createReflectionHistoryStore(window.localStorage);
    const laterReflection: ReflectionHistoryRecord = {
        ...firstReflection,
        id: "reflection-2",
        startedAt: "2026-12-02T10:00:00.000Z",
    };

    await store.save("student@example.com", firstReflection);
    await store.save("student@example.com", laterReflection);

    expect((await store.list("student@example.com")).map(({ id }) => id)).toEqual([
        "reflection-2",
        "reflection-1",
    ]);
});
