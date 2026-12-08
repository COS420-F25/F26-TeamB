// src/screens/ReflectionSummary/ReflectionSummaryView.tsx
//
// The AI usage summary shown after the reflection conversation. It is built
// from the REDACTED logs and generated as soon as the view opens, so the
// student only clicks once ("Generate summary" in the chat).

import React, { useEffect, useRef, useState } from 'react';
import './ReflectionSummaryView.css';
import {
    MDBBtn,
    MDBContainer,
    MDBRow,
    MDBCol,
    MDBCard,
    MDBCardBody,
} from 'mdb-react-ui-kit';
import 'mdb-react-ui-kit/dist/css/mdb.min.css';
import type { ConversationLog, ReflectionSummary } from '../../WeFlectComponents';
import { pct, round } from './ReflectionSummary';
import { ReflectionController } from './ReflectionController';
import type { ReflectionTurn } from './ReflectionController';

interface ReflectionSummaryProps {
    /** The redacted logs; never the raw upload. */
    aiLogs: ConversationLog;
    /** The reflection conversation that came before the summary. */
    reflectionTurns: ReflectionTurn[];
    generateSummary: (logs: ConversationLog) => Promise<ReflectionSummary>;
    screenSetter: React.Dispatch<React.SetStateAction<number>>;
    onSummaryGenerated?: (summary: ReflectionSummary) => void;
}

/** Index of the main dashboard in App's screen list. */
const DASHBOARD_SCREEN_INDEX = 1;

function plural(count: number, word: string): string {
    return `${count} ${word}${count === 1 ? '' : 's'}`;
}

export function ReflectionSummaryView({
    aiLogs,
    reflectionTurns,
    generateSummary,
    screenSetter,
    onSummaryGenerated,
}: ReflectionSummaryProps) {
    const conversation = new ReflectionController().summarizeConversation(reflectionTurns);
    const questionCount = conversation.exchanges.length;
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const [summary, setSummary] = useState<ReflectionSummary | null>(null);
    const hasLogs = aiLogs.conversations.length > 0;
    const summaryRef = useRef<HTMLElement>(null);

    async function handleGenerateSummary() {
        if (!hasLogs) {
            return;
        }

        setIsLoading(true);
        setError(null);

        try {
            const result = await generateSummary(aiLogs);
            setSummary(result);
            onSummaryGenerated?.(result);
        } catch {
            setError("Failed to generate summary");
        } finally {
            setIsLoading(false);
        }
    }

    // The summary appears below the chat, off-screen: scroll it into view so the
    // student sees that "Generate summary" worked.
    useEffect(() => {
        if (summary) {
            summaryRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
        }
    }, [summary]);

    // Generate once, when the view opens.
    useEffect(() => {
        void handleGenerateSummary();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <MDBContainer className="reflection-summary-page">
            {isLoading && <p className="reflection-summary-status">Generating summary...</p>}
            {error && <p className="reflection-summary-status" role="alert">{error}</p>}
            {summary && (
                <section aria-label="AI usage summary" ref={summaryRef}>
                    <p className="reflection-summary-eyebrow">Your reflection</p>
                    <h2 className="reflection-summary-title">AI usage summary</h2>
                    <p>
                        Everything here is an <strong>observation to check against your own memory</strong>:
                        the parser is approximate, and your interpretation always wins.
                    </p>

                    <h3>How often and when</h3>
                    <ul>
                        <li>
                            <strong>{plural(summary.intensity.conversationCount, 'conversation')}</strong>
                            {summary.intensity.firstDate && summary.intensity.lastDate &&
                                ` from ${summary.intensity.firstDate.slice(0, 10)} to ${summary.intensity.lastDate.slice(0, 10)}`}
                            , with {plural(summary.intensity.userPromptCount, 'total prompt')}.
                        </li>
                        <li>An average of <strong>{round(summary.intensity.avgPromptsPerConversation)} prompts per conversation</strong>.</li>
                        <li>
                            <strong>{pct(summary.intensity.multiTurnRatio)} of your conversations were back-and-forth</strong>,
                            and {pct(summary.intensity.singleTurnRatio)} were one-and-done.
                        </li>
                    </ul>

                    <h3>Where AI showed up</h3>
                    <ul>
                        {summary.domains.map((d) => (
                            <li key={d.domain}>{d.label}: {pct(d.share)}</li>
                        ))}
                    </ul>

                    <h3>Why the conversations happened</h3>
                    <MDBRow className="g-2">
                        {summary.purposes.map((p) => (
                            <MDBCol md="6" key={p.purpose}>
                                <MDBCard className="reflection-summary-card">
                                    <MDBCardBody className="reflection-summary-purpose">
                                        <span>{p.label}</span>
                                        <strong>{pct(p.share)}</strong>
                                    </MDBCardBody>
                                </MDBCard>
                            </MDBCol>
                        ))}
                    </MDBRow>

                    <h3>Ownership and work split</h3>
                    <p>The overall signal reads as <strong>“{summary.ownership.label}.”</strong> This isn't a grade.</p>
                    {summary.hasCollaborationSignal && <p>Group work mentioned.</p>}

                    <h3>How you prompt and interact</h3>
                    <ul>
                        <li>Average prompt length: about {Math.round(summary.prompting.avgUserPromptLength)} characters.</li>
                        <li>{pct(summary.prompting.specificityRatio)} look specific and context-rich.</li>
                        <li>You followed up after the first answer in {pct(summary.interaction.followUpRate)} of chats.</li>
                        <li>You revised or pushed back in {pct(summary.interaction.revisionRate)}.</li>
                        <li>You asked for an explanation in {pct(summary.interaction.explanationSeekingRate)}.</li>
                    </ul>

                    {questionCount > 0 && (
                        <section aria-label="Your reflection conversation">
                            <h3>Your reflection conversation</h3>
                            <p>
                                You answered <strong>{conversation.answeredCount} of {plural(questionCount, 'question')}</strong>
                                {conversation.skippedCount > 0 && ` and skipped ${conversation.skippedCount}`}.
                            </p>
                            <ul className="reflection-summary-exchanges">
                                {conversation.exchanges.map((e, i) => (
                                    <li key={i}>
                                        <strong>{e.question}</strong>
                                        <p className={e.reply === null ? 'reflection-summary-skipped' : undefined}>
                                            {e.reply ?? 'Skipped'}
                                        </p>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}

                    <MDBCard className="reflection-summary-card reflection-summary-curious">
                        <MDBCardBody>
                            <p className="reflection-summary-eyebrow">One thing to stay curious about</p>
                            <p>{summary.reliance.caveat}</p>
                        </MDBCardBody>
                    </MDBCard>

                    <MDBBtn className="reflection-summary-back" onClick={() => screenSetter(DASHBOARD_SCREEN_INDEX)}>
                        Back to dashboard
                    </MDBBtn>
                </section>
            )}
        </MDBContainer>
    );
}
