import type { ReflectionTurn } from "../ReflectionSummary/ReflectionController";

export interface ReflectionHistorySummary {
    conversationCount: number;
    promptCount: number;
    domains: string[];
}

export interface ReflectionHistoryRecord {
    id: string;
    startedAt: string;
    title: string;
    goals: string[];
    takeaways: string[];
    turns: ReflectionTurn[];
    summary?: ReflectionHistorySummary;
}

export interface ReflectionHistoryStore {
    list(userId: string): Promise<ReflectionHistoryRecord[]>;
    save(userId: string, reflection: ReflectionHistoryRecord): Promise<void>;
}

const STORAGE_KEY_PREFIX = "kaite-reflection-history:v1:";

function storageKey(userId: string): string {
    if (!userId.trim()) {
        throw new Error("A signed-in user ID is required to access reflection history.");
    }

    return `${STORAGE_KEY_PREFIX}${encodeURIComponent(userId)}`;
}

function isReflectionTurn(value: unknown): value is ReflectionTurn {
    if (typeof value !== "object" || value === null) {
        return false;
    }

    const turn = value as Record<string, unknown>;
    return (turn.role === "you" || turn.role === "weflect") && typeof turn.text === "string";
}

function isStringArray(value: unknown): value is string[] {
    return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isReflectionHistorySummary(value: unknown): value is ReflectionHistorySummary {
    if (typeof value !== "object" || value === null) {
        return false;
    }

    const summary = value as Record<string, unknown>;
    return typeof summary.conversationCount === "number" &&
        typeof summary.promptCount === "number" &&
        isStringArray(summary.domains);
}

function isReflectionHistoryRecord(value: unknown): value is ReflectionHistoryRecord {
    if (typeof value !== "object" || value === null) {
        return false;
    }

    const record = value as Record<string, unknown>;
    return typeof record.id === "string" &&
        typeof record.startedAt === "string" &&
        Number.isFinite(Date.parse(record.startedAt)) &&
        typeof record.title === "string" &&
        isStringArray(record.goals) &&
        isStringArray(record.takeaways) &&
        Array.isArray(record.turns) &&
        record.turns.every(isReflectionTurn) &&
        (record.summary === undefined || isReflectionHistorySummary(record.summary));
}

function readRecords(storage: Storage, key: string): ReflectionHistoryRecord[] {
    const stored = storage.getItem(key);
    if (stored === null) {
        return [];
    }

    const parsed: unknown = JSON.parse(stored);
    if (!Array.isArray(parsed) || !parsed.every(isReflectionHistoryRecord)) {
        throw new Error("Stored reflection history has an invalid format.");
    }

    return parsed;
}

function newestFirst(records: ReflectionHistoryRecord[]): ReflectionHistoryRecord[] {
    return [...records].sort((a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt));
}

export function createReflectionHistoryStore(storage: Storage): ReflectionHistoryStore {
    return {
        async list(userId) {
            return newestFirst(readRecords(storage, storageKey(userId)));
        },
        async save(userId, reflection) {
            if (!isReflectionHistoryRecord(reflection)) {
                throw new Error("Reflection history record has an invalid format.");
            }
            const key = storageKey(userId);
            const records = readRecords(storage, key);
            const updated = records.filter((record) => record.id !== reflection.id);
            updated.push(reflection);
            storage.setItem(key, JSON.stringify(newestFirst(updated)));
        },
    };
}
