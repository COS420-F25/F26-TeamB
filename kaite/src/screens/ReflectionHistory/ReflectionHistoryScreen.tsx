import React from "react";
import KaiteNavBar from "../../components/KaiteNavBar/KaiteNavBar";
import type { ReflectionHistoryRecord, ReflectionHistoryStore } from "./reflectionHistoryStore";
import { createReflectionHistoryStore } from "./reflectionHistoryStore";
import "./ReflectionHistoryScreen.css";

interface ReflectionHistoryScreenProps {
    screenSetter: React.Dispatch<React.SetStateAction<number>>;
    userId: string | null;
    historyStore?: ReflectionHistoryStore;
    onLogout?: () => void;
}

interface HistoryReadResult {
    records: ReflectionHistoryRecord[];
    error: string | null;
    loading: boolean;
}

function errorMessage(error: unknown): string {
    return error instanceof Error ? error.message : "Could not load reflection history.";
}

function initialHistory(userId: string | null): HistoryReadResult {
    if (!userId) {
        return { records: [], error: "Sign in to view your reflection history.", loading: false };
    }
    return { records: [], error: null, loading: true };
}

function matchesSearch(record: ReflectionHistoryRecord, query: string): boolean {
    if (!query) {
        return true;
    }

    const searchableText = [
        record.title,
        ...record.goals,
        ...record.takeaways,
        ...record.turns.map((turn) => turn.text),
        ...(record.summary?.domains ?? []),
    ].join(" ").toLowerCase();
    return searchableText.includes(query.toLowerCase());
}

function plural(count: number, word: string): string {
    return `${count} ${word}${count === 1 ? "" : "s"}`;
}

function ReflectionHistoryScreen({
    screenSetter,
    userId,
    historyStore,
    onLogout,
}: ReflectionHistoryScreenProps): React.JSX.Element {
    const store = React.useMemo(
        () => historyStore ?? createReflectionHistoryStore(window.localStorage),
        [historyStore],
    );
    const [history, setHistory] = React.useState(() => initialHistory(userId));
    const [query, setQuery] = React.useState("");
    const [selectedId, setSelectedId] = React.useState<string | null>(null);
    const filteredRecords = history.records.filter((record) => matchesSearch(record, query.trim()));
    const selected = filteredRecords.find((record) => record.id === selectedId) ?? filteredRecords[0] ?? null;

    React.useEffect(() => {
        if (!userId) {
            setHistory(initialHistory(userId));
            return;
        }

        let cancelled = false;
        setHistory({ records: [], error: null, loading: true });
        void Promise.resolve().then(() => store.list(userId)).then((records) => {
            if (!cancelled) {
                setHistory({ records, error: null, loading: false });
                setSelectedId(records[0]?.id ?? null);
            }
        }).catch((error: unknown) => {
            console.error("Could not load reflection history:", error);
            if (!cancelled) {
                setHistory({ records: [], error: errorMessage(error), loading: false });
            }
        });

        return () => {
            cancelled = true;
        };
    }, [store, userId]);

    return (
        <>
            <KaiteNavBar screenSetter={screenSetter} onLogout={onLogout} />
            <main className="reflection-history-page">
                <header className="reflection-history-heading">
                    <p className="reflection-history-eyebrow">YOUR KAIte WORKSPACE</p>
                    <h1>Reflection history</h1>
                    <p>Return to your goals, takeaways, and conversations from earlier reflections.</p>
                </header>

                <p className="reflection-history-notice">
                    Stored only in this browser. Not synced or protected by production authentication; avoid shared devices.
                </p>

                {history.error && <p className="reflection-history-error" role="alert">{history.error}</p>}
                {history.loading && <p role="status">Loading reflection history...</p>}

                {!history.loading && !history.error && history.records.length === 0 && (
                    <section className="reflection-history-empty">
                        <h2>No previous reflections yet</h2>
                        <p>Complete a reflection conversation and it will appear here.</p>
                    </section>
                )}

                {!history.loading && !history.error && history.records.length > 0 && (
                    <div className="reflection-history-layout">
                        <section className="reflection-history-sidebar" aria-label="Previous reflections">
                            <label htmlFor="reflection-history-search">Search reflections</label>
                            <input
                                id="reflection-history-search"
                                type="search"
                                value={query}
                                onChange={(event) => setQuery(event.target.value)}
                                placeholder="Search goals, takeaways, or conversations"
                            />

                            <div className="reflection-history-list">
                                {filteredRecords.map((record) => (
                                    <button
                                        type="button"
                                        key={record.id}
                                        className={`reflection-history-item${record.id === selected?.id ? " is-selected" : ""}`}
                                        aria-pressed={record.id === selected?.id}
                                        onClick={() => setSelectedId(record.id)}
                                    >
                                        <span>{record.title}</span>
                                        <time dateTime={record.startedAt}>
                                            {new Date(record.startedAt).toLocaleDateString()}
                                        </time>
                                    </button>
                                ))}
                                {filteredRecords.length === 0 && (
                                    <p className="reflection-history-no-results">No reflections match your search.</p>
                                )}
                            </div>
                        </section>

                        {selected && (
                            <article className="reflection-history-detail">
                                <header>
                                    <p className="reflection-history-eyebrow">PREVIOUS REFLECTION</p>
                                    <h2>{selected.title}</h2>
                                    <time dateTime={selected.startedAt}>
                                        {new Date(selected.startedAt).toLocaleDateString()}
                                    </time>
                                </header>

                                <section aria-label="Summary at a glance" className="reflection-history-card">
                                    <h3>Summary at a glance</h3>
                                    {selected.summary ? (
                                        <>
                                            <p>
                                                {plural(selected.summary.conversationCount, "AI conversation")}
                                                {" · "}
                                                {plural(selected.summary.promptCount, "prompt")}
                                            </p>
                                            {selected.summary.domains.length > 0 && (
                                                <ul>
                                                    {selected.summary.domains.map((domain) => (
                                                        <li key={domain}>{domain}</li>
                                                    ))}
                                                </ul>
                                            )}
                                        </>
                                    ) : (
                                        <p>A summary is not available for this reflection yet.</p>
                                    )}
                                </section>

                                <section aria-label="Reflection goals" className="reflection-history-card">
                                    <h3>Goals</h3>
                                    {selected.goals.length > 0 ? (
                                        <ul>{selected.goals.map((goal, index) => <li key={`${goal}-${index}`}>{goal}</li>)}</ul>
                                    ) : (
                                        <p>No goals were saved for this reflection.</p>
                                    )}
                                </section>

                                <section aria-label="Reflection takeaways" className="reflection-history-card">
                                    <h3>Takeaways</h3>
                                    {selected.takeaways.length > 0 ? (
                                        <ul>{selected.takeaways.map((takeaway, index) => <li key={`${takeaway}-${index}`}>{takeaway}</li>)}</ul>
                                    ) : (
                                        <p>No takeaways were saved for this reflection.</p>
                                    )}
                                </section>

                                <section aria-label="Reflection conversation" className="reflection-history-conversation">
                                    <h3>Your reflection conversation</h3>
                                    <ol>
                                        {selected.turns.map((turn, index) => (
                                            <li key={`${selected.id}-${index}`} className={`reflection-history-turn is-${turn.role}`}>
                                                <strong>{turn.role === "you" ? "You" : "KAIte"}</strong>
                                                <p>{turn.text}</p>
                                            </li>
                                        ))}
                                    </ol>
                                </section>
                            </article>
                        )}
                    </div>
                )}
            </main>
        </>
    );
}

export default ReflectionHistoryScreen;
