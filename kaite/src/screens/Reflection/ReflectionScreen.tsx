import React from 'react';
import KaiteNavBar from '../../components/KaiteNavBar/KaiteNavBar';
import { WeflectFlow } from '../../WeFlectComponents/react/WeflectFlow';
import { createWeflectServer } from '../../WeFlectComponents/server/weflectServer';
import type { ConversationLog } from '../../WeFlectComponents/logic/types';
import type { ChatTurnData } from '../../WeFlectComponents/react/hooks/useReflectionChat';
import { ReflectionSummaryView } from '../ReflectionSummary/ReflectionSummaryView';
import { ReflectionController } from '../ReflectionSummary/ReflectionController';
import type { ReflectionTurn } from '../ReflectionSummary/ReflectionController';
import type { ReflectionSummary } from '../../WeFlectComponents/logic/types';
import { createReflectionHistoryStore } from '../ReflectionHistory/reflectionHistoryStore';
import type {
  ReflectionHistoryRecord,
  ReflectionHistoryStore,
  ReflectionHistorySummary,
} from '../ReflectionHistory/reflectionHistoryStore';
import { readUserGoalTitles } from '../GoalConfig/GoalConfigGlobals';

/** Index of the upload screen in App's screen list; where Back and a missing log lead. */
const UPLOAD_SCREEN_INDEX = 2;

// Same-origin requests; in development the CRA proxy forwards /api to the weflect server.
const server = createWeflectServer();

interface ReflectionScreenProps {
    screenSetter: React.Dispatch<React.SetStateAction<number>>;
    /** The conversations parsed on the upload screen; null if the user got here without uploading. */
    log: ConversationLog | null;
    userId?: string | null;
    historyStore?: ReflectionHistoryStore;
    onLogout?: () => void;
}

/** What the reflection summary is built from: the REDACTED log and the reflection conversation. */
interface SummaryRequest {
    redactedLog: ConversationLog;
    turns: ReflectionTurn[];
}

/** The chat's turns in the summary's own shape (agent text is the raw Markdown). */
function toReflectionTurns(turns: ChatTurnData[]): ReflectionTurn[] {
  return turns.map((t) => (t.role === 'you' ? { role: 'you', text: t.text } : { role: 'weflect', text: t.raw }));
}

/**
 * Everything after the upload screen: redaction review, profile dashboard,
 * framing preferences and the reflection chat, run by WeflectFlow. After the
 * chat, "Generate summary" shows the reflection summary underneath.
 */
function ReflectionScreen({
  screenSetter,
  log,
  userId,
  historyStore: providedHistoryStore,
  onLogout,
}: ReflectionScreenProps): React.JSX.Element | null {
  const [summaryRequest, setSummaryRequest] = React.useState<SummaryRequest | null>(null);
  const [historyId] = React.useState(
    () => `reflection-${Date.now()}-${Math.random().toString(36).slice(2)}`,
  );
  const [startedAt] = React.useState(() => new Date().toISOString());
  const [latestTurns, setLatestTurns] = React.useState<ReflectionTurn[]>([]);
  const [historyError, setHistoryError] = React.useState<string | null>(null);
  const historyWriteQueue = React.useRef<Promise<void>>(Promise.resolve());
  const historyStore = React.useMemo(
    () => providedHistoryStore ?? createReflectionHistoryStore(window.localStorage),
    [providedHistoryStore],
  );
  const [goalSnapshot] = React.useState(() => {
    try {
      return { goals: readUserGoalTitles(window.localStorage), error: null };
    } catch (error) {
      console.error("Could not read configured goals:", error);
      return {
        goals: [] as string[],
        error: error instanceof Error ? error.message : "Could not read configured goals.",
      };
    }
  });

  const makeHistoryRecord = React.useCallback((turns: ReflectionTurn[], summary?: ReflectionHistorySummary): ReflectionHistoryRecord => {
    const conversation = new ReflectionController().summarizeConversation(turns);
    const takeaways = conversation.exchanges.flatMap((exchange) =>
      exchange.reply === null ? [] : [exchange.reply],
    );

    return {
      id: historyId,
      startedAt,
      title: goalSnapshot.goals[0] ?? `Reflection from ${new Date(startedAt).toLocaleDateString()}`,
      goals: goalSnapshot.goals,
      takeaways,
      turns,
      ...(summary ? { summary } : {}),
    };
  }, [goalSnapshot.goals, historyId, startedAt]);

  const enqueueHistorySave = React.useCallback((record: ReflectionHistoryRecord, errorMessage: string): void => {
    if (!userId) {
      return;
    }

    historyWriteQueue.current = historyWriteQueue.current
      .then(() => historyStore.save(userId, record))
      .then(
        () => setHistoryError(null),
        (error: unknown) => {
          console.error("Could not save reflection history:", error);
          setHistoryError(errorMessage);
        },
      );
  }, [historyStore, userId]);

  const persistTurns = React.useCallback((turns: ReflectionTurn[]): void => {
    setLatestTurns(turns);
    if (!userId || turns.length === 0) {
      return;
    }
    enqueueHistorySave(makeHistoryRecord(turns), "Could not save this reflection in your browser.");
  }, [enqueueHistorySave, makeHistoryRecord, userId]);

  const persistSummary = React.useCallback((summary: ReflectionSummary): void => {
    if (!userId || latestTurns.length === 0) {
      return;
    }
    enqueueHistorySave(makeHistoryRecord(latestTurns, {
        conversationCount: summary.intensity.conversationCount,
        promptCount: summary.intensity.userPromptCount,
        domains: summary.domains.map((domain) => domain.label),
      }), "Could not save this reflection summary in your browser.");
  }, [enqueueHistorySave, latestTurns, makeHistoryRecord, userId]);

  React.useEffect(() => {
    if (!log) screenSetter(UPLOAD_SCREEN_INDEX);
  }, [log, screenSetter]);

  if (!log) return null;

  return (
    <>
      <KaiteNavBar screenSetter={screenSetter} onLogout={onLogout} />
      {/* kaite-page paints the full width behind the flow's centred column. */}
      <div className="kaite-page">
        <WeflectFlow
          server={server}
          initialLog={log}
          onExit={() => screenSetter(UPLOAD_SCREEN_INDEX)}
          onRequestSummary={(redactedLog, turns) => setSummaryRequest({ redactedLog, turns: toReflectionTurns(turns) })}
          onConversationUpdate={persistTurns}
        />
        {goalSnapshot.error && (
          <p role="alert" className="reflection-history-error">
            Configured goal titles could not be loaded and are not included in this reflection's history.
          </p>
        )}
        {historyError && <p role="alert" className="reflection-history-error">{historyError}</p>}
        {summaryRequest && (
          <ReflectionSummaryView
            aiLogs={summaryRequest.redactedLog}
            reflectionTurns={summaryRequest.turns}
            generateSummary={async (logs) => new ReflectionController().generateSummary(logs)}
            screenSetter={screenSetter}
            onSummaryGenerated={persistSummary}
          />
        )}
      </div>
    </>
  );
}

export default ReflectionScreen;
