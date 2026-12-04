import React from 'react';
import KaiteNavBar from '../../components/KaiteNavBar/KaiteNavBar';
import { WeflectFlow } from '../../WeFlectComponents/react/WeflectFlow';
import { createWeflectServer } from '../../WeFlectComponents/server/weflectServer';
import type { ConversationLog } from '../../WeFlectComponents/logic/types';

/** Index of the upload screen in App's screen list; where Back and a missing log lead. */
const UPLOAD_SCREEN_INDEX = 2;

// Same-origin requests; in development the CRA proxy forwards /api to the weflect server.
const server = createWeflectServer();

interface ReflectionScreenProps {
    screenSetter: React.Dispatch<React.SetStateAction<number>>;
    /** The conversations parsed on the upload screen; null if the user got here without uploading. */
    log: ConversationLog | null;
}

/**
 * Everything after the upload screen: redaction review, profile dashboard,
 * framing preferences and the reflection chat, run by WeflectFlow.
 */
function ReflectionScreen({ screenSetter, log }: ReflectionScreenProps): React.JSX.Element | null {
  React.useEffect(() => {
    if (!log) screenSetter(UPLOAD_SCREEN_INDEX);
  }, [log, screenSetter]);

  if (!log) return null;

  return (
    <>
      <KaiteNavBar screenSetter={screenSetter} />
      {/* kaite-page paints the full width behind the flow's centred column. */}
      <div className="kaite-page">
        <WeflectFlow server={server} initialLog={log} onExit={() => screenSetter(UPLOAD_SCREEN_INDEX)} />
      </div>
    </>
  );
}

export default ReflectionScreen;
