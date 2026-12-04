// src/screens/ReflectionSummary/ReflectionSummaryView.tsx

import { useState } from 'react';
import type { ConversationLog, ReflectionSummary } from '../../WeFlectComponents';

interface ReflectionSummaryProps {
    aiLogs: ConversationLog;
    generateSummary: (logs: ConversationLog) => Promise<ReflectionSummary>;
    screenSetter: React.Dispatch<React.SetStateAction<number>>;
    setAILogs: React.Dispatch<React.SetStateAction<ConversationLog>>;
}

export function ReflectionSummaryView({ aiLogs, generateSummary, screenSetter, setAILogs }: ReflectionSummaryProps) {
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const [summary, setSummary] = useState<ReflectionSummary | null>(null);
    const hasLogs = aiLogs.conversations.length > 0;

    async function handleGenerateSummary() {
        if (!hasLogs) {
            return;
        }

        setIsLoading(true);
        setError(null);

        try {
            const result = await generateSummary(aiLogs);
            setSummary(result);
        } catch {
            setError("Failed to generate summary");
        } finally {
            setIsLoading(false);
        }
    }

    return (
        <div>
            {/* One summary per reflection: the button goes away once it is shown. */}
            {!summary && (
                <button onClick={handleGenerateSummary} disabled={!hasLogs || isLoading}>
                    {isLoading ? "Generating..." : "Generate summary"}
                </button>
            )}
            {error && <p>{error}</p>}
            {summary && (
                <section aria-label="AI usage summary">
                    <h2>AI usage summary</h2>
                    <ul>
                        <li>Conversations: {summary.intensity.conversationCount}</li>
                        <li>Prompts: {summary.intensity.userPromptCount}</li>
                        <li>Ownership: {summary.ownership.label}</li>
                        <li>Domains: {summary.domains.map((d) => d.label).join(", ")}</li>
                        <li>Purposes: {summary.purposes.map((p) => p.label).join(", ")}</li>
                    </ul>
                </section>
            )}
        </div>
    );
}
