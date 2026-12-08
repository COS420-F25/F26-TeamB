// KAIte/react/screens/ReflectionChat.tsx
//
// Full reflection chat page: the log of turns and the composer. The student
// decides when the conversation is over by clicking "Generate summary".

import { useCallback, useEffect } from "react";
import { ChatLog } from "../components/chat/ChatLog";
import { Composer } from "../components/chat/Composer";
import { Screen } from "../components/Screen";
import type { SendMessage } from "../../server/types";
import { useReflectionChat } from "../hooks/useReflectionChat";
import type { ChatTurnData } from "../hooks/useReflectionChat";
import type { ReflectionTurn } from "../../../screens/ReflectionSummary/ReflectionController";

function toReflectionTurn(turn: ChatTurnData): ReflectionTurn {
  return {
    role: turn.role,
    text: turn.role === "you" ? turn.text : turn.raw,
  };
}

export interface ReflectionChatProps {
  /** The server session to talk to. While null the chat is idle. */
  sessionId: string | null;
  /** Sends one student message and streams the reply. */
  sendMessage: SendMessage;
  active?: boolean;
  /** Tells the parent the conversation is over, passing its turns for the summary. */
  onRequestSummary: (turns: ChatTurnData[]) => void;
  /** Publishes the current conversation so the host can save it as it is held. */
  onConversationUpdate?: (turns: ReflectionTurn[]) => void;
  /** True once the summary is shown. */
  summaryShown?: boolean;
  /** Enables intentional errors during practice mode. */
  practiceMode?: boolean;
  errorFrequency?: number;
  highlightErrors?: boolean;
}

export function ReflectionChat({
  sessionId,
  sendMessage,
  active,
  onRequestSummary,
  onConversationUpdate,
  summaryShown = false,
  practiceMode = false,
  errorFrequency = 0.5,
  highlightErrors = false,
}: ReflectionChatProps) {
  const chat = useReflectionChat(sessionId, sendMessage, practiceMode, errorFrequency);
  const { busy, send: sendToChat, skip, turns } = chat;
  const publishTurns = useCallback((turns: ChatTurnData[]) => {
    onConversationUpdate?.(turns.map(toReflectionTurn));
  }, [onConversationUpdate]);

  useEffect(() => {
    if (!busy) {
      publishTurns(turns);
    }
  }, [busy, turns, publishTurns]);

  const send = useCallback((text: string) => {
    onConversationUpdate?.([...turns.map(toReflectionTurn), { role: "you", text }]);
    sendToChat(text);
  }, [onConversationUpdate, sendToChat, turns]);

  // The student must have replied at least once.
  const hasReplied = turns.some((t) => t.role === "you");

  return (
    <Screen id="s-chat" active={active} canvas={false}>
      <div className="leaf">
        <ChatLog
          turns={turns}
          highlightErrors={highlightErrors}
        />
        {/* Once the summary is shown the conversation is over. */}
        <Composer
          disabled={busy || summaryShown}
          onSend={send}
          onSkip={skip}
        />
        {!summaryShown && (
          <button
            type="button"
            className="btn primary"
            disabled={busy || !sessionId || !hasReplied}
            onClick={() => onRequestSummary(turns)}
          >
            Generate summary
          </button>
        )}
      </div>
    </Screen>
  );
}