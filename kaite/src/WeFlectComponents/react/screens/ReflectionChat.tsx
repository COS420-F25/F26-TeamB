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
  /** Sends one student message and streams the reply; see KAIte/server/types.ts. */
  sendMessage: SendMessage;
  active?: boolean;
  /** Tells the parent the conversation is over, passing its turns for the summary. */
  onRequestSummary: (turns: ChatTurnData[]) => void;
  /** True once the summary is shown; the Generate summary button disappears and the chat locks. */
  summaryShown?: boolean;
}

export function ReflectionChat({ sessionId, sendMessage, active, onRequestSummary, summaryShown = false }: ReflectionChatProps) {
  const chat = useReflectionChat(sessionId, sendMessage);
  // The summary comes after a conversation: the student must have replied at least once.
  const hasReplied = chat.turns.some((t) => t.role === "you");

  return (
    // No .canvas here: .leaf gives a narrower reading column.
    <Screen id="s-chat" active={active} canvas={false}>
      <div className="leaf">
        <ChatLog turns={chat.turns} />
        {/* Once the summary is shown the conversation is over: the student can't keep chatting. */}
        <Composer disabled={chat.busy || summaryShown} onSend={chat.send} onSkip={chat.skip} />
        {!summaryShown && (
          <button type="button" className="btn primary"
            disabled={chat.busy || !sessionId || !hasReplied}
            onClick={() => onRequestSummary(chat.turns)}>Generate summary</button>
        )}
      </div>
    </Screen>
  );
}
