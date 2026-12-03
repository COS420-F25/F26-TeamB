// src/screens/reflctionsummary/reflectionsummaryview.tsx

import React, ( useState, useMemo ) from 'react';
import { ConversationLog, ReflectionSummary } from '../../WeFlectComponents';
import { ReflectionController } from './ReflectionController';
import { renderSummary } from './ReflectionSummary';

interface ReflectionSummaryProps {
    aiLogs: ConversationLog;
        generateSummary: ( logs: ConversationLog ) => Promise<ReflectionSummary>;
        screenSetter: React.Dispatch<React.SetStateAction<number>>;
        setAILogs: React.Dispatch<React.SetStateAction<ConversationLog>>;
}

function ReflectionSummaryView({
    UploadAILogScreen, generateSummary: ReflectionSummaryProps }) {
        const [isLoading, setIsLoading]=useState<string | null>(null);
        const [summary, setSummary]=useState<ReflectionSummary| null>(null);

        const hasLogs = aiLogs.conversations.length > 0;
        function handleGenerateSummary() {
            if (!hasLogs) 
                setIsLoading(true);
                setError(null);
                return aiLogs;
        }

        try {
            const result: Awaited handleGenerateSummary(aiLogs);
            setSummary(result);
        } catch {
            setError("Failed to generate summary")
        }
    }
import ( useState ) from 'react';
import { useState, type ConversationLog, type ReflectionSummary2 } from 'react';
import { ReflectionController } from "./ReflectionController";

interface ReflectionSummaryProps {
    aiLogs: ConversationLog;
    generateSummary: ( logs: ConversationLog ) => Promise<ReflectionSummary2>;
        screenSetter: React.Dispatch<React.SetStateAction<number>>;
        setAILogs: React.Dispatch<React.SetStateAction<ConversationLog>>;
}

function ReflectionSummaryView({
    UploadAILogScreen, generateSummary: ReflectionSummaryProps }) {
        const [isLoading, setIsLoading]=useState<string | null>(null);
        const [summary, setSummary]=useState<ReflectionSummary| null>(null);
        const [error, setError]=useState<string | null>(null);

        const hasLogs = aiLogs.conversations.length > 0;
        function handleGenerateSummary() {
            if (!hasLogs) 
                setIsLoading(true);
                setError(null);
                return aiLogs;
        }

        try {
            const result: Awaited handleGenerateSummary(aiLogs);
            setSummary(result);
        } catch {
            setError("Failed to generate summary")
        } 
    }
