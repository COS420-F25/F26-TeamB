import React from 'react';
import KaiteNavBar from '../../components/KaiteNavBar/KaiteNavBar';
import { WeflectFlow } from '../../WeFlectComponents/react/WeflectFlow';
import { createWeflectServer } from '../../WeFlectComponents/server/weflectServer';
import type { ConversationLog } from '../../WeFlectComponents/logic/types';
import type { ChatTurnData } from '../../WeFlectComponents/react/hooks/useReflectionChat';
import { ReflectionSummaryView } from '../ReflectionSummary/ReflectionSummaryView';
import { ReflectionController } from '../ReflectionSummary/ReflectionController';
import type { ReflectionTurn } from '../ReflectionSummary/ReflectionController';

/** Index of the upload screen in App's screen list; where Back and a missing log lead. */
const UPLOAD_SCREEN_INDEX = 2;

// Same-origin requests; in development the CRA proxy forwards /api to the weflect server.
const server = createWeflectServer();

interface ReflectionScreenProps {
    screenSetter: React.Dispatch<React.SetStateAction<number>>;
    /** The conversations parsed on the upload screen; null if the user got here without uploading. */
    log: ConversationLog | null;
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
function ReflectionScreen({ screenSetter, log }: ReflectionScreenProps): React.JSX.Element | null {
  const [summaryRequest, setSummaryRequest] = React.useState<SummaryRequest | null>(null);

  React.useEffect(() => {
    if (!log) screenSetter(UPLOAD_SCREEN_INDEX);
  }, [log, screenSetter]);

  if (!log) return null;

  return (
    <>
      <KaiteNavBar screenSetter={screenSetter} />
      {/* kaite-page paints the full width behind the flow's centred column. */}
      <div className="kaite-page">
        <WeflectFlow
          server={server}
          initialLog={log}
          onExit={() => screenSetter(UPLOAD_SCREEN_INDEX)}
          onRequestSummary={(redactedLog, turns) => setSummaryRequest({ redactedLog, turns: toReflectionTurns(turns) })}
        />
        {summaryRequest && (
          <ReflectionSummaryView
            aiLogs={summaryRequest.redactedLog}
            reflectionTurns={summaryRequest.turns}
            generateSummary={async (logs) => new ReflectionController().generateSummary(logs)}
            screenSetter={screenSetter}
          />
        )}
      </div>
    </>
  );
}

export default ReflectionScreen;
