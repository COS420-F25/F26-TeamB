import React from 'react';
import { MDBContainer } from 'mdb-react-ui-kit';
import './UploadAILogScreen.css';
import FileUploadBox from './FileUploadBox';
import type { ImportedFiles } from '../../WeFlectComponents/react/hooks/useImportedFiles';
import type { ConversationLog } from '../../WeFlectComponents/logic/types';
import KaiteNavBar from '../../components/KaiteNavBar/KaiteNavBar';

interface uploadAILogScreenProps {
    screenSetter: React.Dispatch<React.SetStateAction<number>>;
    messageSetter: React.Dispatch<React.SetStateAction<string>>;
    message?: string;
    /**
     * The imported files (useImportedFiles), owned by App so the list is still
     * there when the user comes Back from the redaction review.
     */
    files: ImportedFiles;
    /** Called with the merged log when the user continues to the redaction review. */
    onContinue?: (log: ConversationLog) => void;
    onLogout?: () => void;
}

function UploadAILogScreen({ screenSetter, messageSetter, message, files, onContinue, onLogout }: uploadAILogScreenProps): React.JSX.Element {
  const switchToMainScreen = (): void => {
    messageSetter('');
    screenSetter(1);
  }

  // files.log is null until at least one conversation has parsed.
  const continueToReview = (): void => {
    if (files.log) onContinue?.(files.log);
  }
  return (
    <>
    {/* Navigation bar */}
    <KaiteNavBar screenSetter={screenSetter} onLogout={onLogout} />
    <MDBContainer fluid className="upload-screen">
      {/* Main content */}
      
      <main className="upload-main">
        {message && <div key={message} className="upload-toast" role="status" aria-live="polite">{message}</div>}
        <section className="upload-intro">
          <h1>Import your AI chats</h1>

          <p>
            Add export files - or a whole folder of them - from ChatGPT,
            Claude, Claude Code, or Gemini (JSON, JSONL, or pasted text).
            <strong>
              {' '}For the best reflection conversations, use full AI usage
              logs rather than pasted chats.
            </strong>
            {' '}Logs give KAIte more context to work with, so it can spot
            patterns in your AI habits over time.
          </p>

          <p className="upload-privacy">
            <span aria-hidden="true">♙</span>
            Files are read on your device. Nothing is uploaded to a server.
          </p>

          <div className="upload-help">
            <button type="button" className="upload-outline-button">
              How do I get my AI logs? <span aria-hidden="true">↗</span>
            </button>
            <span>
              Step-by-step for ChatGPT, Claude, Claude Code and Gemini.
              Opens in a new tab.
            </span>
          </div>
        </section>

        {/* CollaboraITE import */}
        <section className="collaboraite-card">
          <div className="collaboraite-icon" aria-hidden="true">
            <span>▢</span>
          </div>

          <div className="collaboraite-description">
            <h2>Import conversations from CollaborAITE</h2>
            <p>
              Bring in the AI conversations you've had on CollaborAITE.
              You'll pick which chats to include before KAIte looks at
              anything.
            </p>
          </div>

          <button type="button" className="upload-outline-button collaboraite-button">
            Choose CollaborAITE chats
          </button>
        </section>

        {/* Divider */}
        <div className="upload-divider">
          <span>OR UPLOAD FILES FROM OTHER AI TOOLS</span>
        </div>

        {/* File upload area */}
        <FileUploadBox files={files} />

        {/* Bottom navigation */}
        <footer className="upload-footer">
          <button type="button" onClick={switchToMainScreen} className="upload-outline-button">
            Back
          </button>

          <div className="upload-continue">
            <span>Add at least one chat or file to continue</span>
            <button
              type="button"
              className="upload-continue-button"
              disabled={!files.log}
              onClick={continueToReview}
            >
              CONTINUE TO REVIEW <span aria-hidden="true">→</span>
            </button>
          </div>
        </footer>
      </main>
    </MDBContainer>
    </>
  );
};

export default UploadAILogScreen;