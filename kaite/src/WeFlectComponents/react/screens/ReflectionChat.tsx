// KAIte/react/screens/ReflectionChat.tsx
//
// Full reflection chat page: the log of turns and the composer. The student
// decides when the conversation is over by clicking "Generate summary".

import { ChatLog } from "../components/chat/ChatLog";
import { Composer } from "../components/chat/Composer";
import { Screen } from "../components/Screen";
import type { SendMessage } from "../../server/types";
import { useReflectionChat } from "../hooks/useReflectionChat";
import type { ChatTurnData } from "../hooks/useReflectionChat";

export interface ReflectionChatProps {
  /** The server session to talk to. While null the chat is idle. */
  sessionId: string | null;
  /** Sends one student message and streams the reply. */
  sendMessage: SendMessage;
  active?: boolean;
  /** Tells the parent the conversation is over, passing its turns for the summary. */
  onRequestSummary: (turns: ChatTurnData[]) => void;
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
  summaryShown = false,
  practiceMode = false,
  errorFrequency = 0.5,
  highlightErrors = false,
}: ReflectionChatProps) {
  const chat = useReflectionChat(sessionId, sendMessage, practiceMode, errorFrequency);

  // The student must have replied at least once.
  const hasReplied = chat.turns.some((t) => t.role === "you");

  return (
    <Screen id="s-chat" active={active} canvas={false}>
      <div className="leaf">
        <ChatLog
          turns={chat.turns}
          highlightErrors={highlightErrors}
        />
        {/* Once the summary is shown the conversation is over. */}
        <Composer
          disabled={chat.busy || summaryShown}
          onSend={chat.send}
          onSkip={chat.skip}
        />
        {!summaryShown && (
          <button
            type="button"
            className="btn primary"
            disabled={chat.busy || !sessionId || !hasReplied}
            onClick={() => onRequestSummary(chat.turns)}
          >
            Generate summary
          </button>
        )}
      </div>
    </Screen>
  );
}