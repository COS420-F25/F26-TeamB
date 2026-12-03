// src/screens/reflctionsummary/reflectionsummaryview.tsx

import { useState } from 'react';
import type { ConversationLog, ReflectionSummary } from '../../WeFlectComponents';

interface ReflectionSummaryProps {
    aiLogs: ConversationLog;
        generateSummary: ( logs: ConversationLog ) => Promise<ReflectionSummary>;
        screenSetter: React.Dispatch<React.SetStateAction<number>>;
        setAILogs: React.Dispatch<React.SetStateAction<ConversationLog>>;
}

export function ReflectionSummaryView({aiLogs, generateSummary, screenSetter, setAILogs}: ReflectionSummaryProps) {
        const [isLoading, setIsLoading]=useState<string | null>(null);
        const [error, setError]=useState<string | null>(null);
        const [summary, setSummary]=useState<ReflectionSummary | null>(null);
        const hasLogs = aiLogs.conversations.length > 0;

        async function handleGenerateSummary() {
            if (!hasLogs) {
                return;
            }

        setIsLoading(true);
        setError(null);

        try {
            const result: await generateSummary(aiLogs);
            setSummary(result);
        } catch {
            setError("Failed to generate summary")
        } finally {
            setIsLoading(false);
        }
    } return (
        <div>
            <button onClick => {handleGenerateSummary}
            disabled={!hasLogs || isLoading}>
                {isLoading ? "Generating..." : "Generate Summary"}</button>
                {error && <p>{error}</p>}}
        </div>
    );
}
    