import React from 'react';
import './ErrorInsertionModeScreen.css';
import { WeflectFlow } from '../../WeFlectComponents/react/WeflectFlow';
import { createWeflectServer } from '../../WeFlectComponents/server/weflectServer';
import {
  ErrorSettings,
  defaultErrorSettings,
} from '../../components/ErrorInsertionMode/ErrorSettingsCard';

// Allows the user to return to the main dashboard.
interface ErrorInsertionModeScreenProps {
  screenSetter: React.Dispatch<React.SetStateAction<number>>;
}

const practiceServer = createWeflectServer();

function ErrorInsertionModeScreen({
  screenSetter,
}: ErrorInsertionModeScreenProps): React.JSX.Element {
  const [showAIConversation, setShowAIConversation] = React.useState(false);

  // User-adjustable error settings.
  const [errorSettings, setErrorSettings] =
    React.useState<ErrorSettings>({
      ...defaultErrorSettings,
      errorFrequency: 0.2,
    });
  const [highlightErrors, setHighlightErrors] = React.useState(false);

  // Switch to the reflection flow when the user starts a conversation.
  if (showAIConversation) {
    return (
      <WeflectFlow
        server={practiceServer}
        practiceMode={true}
        errorFrequency={errorSettings.errorEnabled ? errorSettings.errorFrequency : 0}
        highlightErrors={highlightErrors}
      />
    );
  }
  return (
    <div className="error-page">
      <header className="error-hero">
        <p className="error-eyebrow">KAITE PRACTICE MODE</p>
        <h1 className="error-heading">Error insertion</h1>
        <p className="error-description">
          Practice spotting intentional errors in AI responses
          and improve your ability to identify AI mistakes.
        </p>
      </header>
      <div className="error-layout">
        <div className="error-column">
          <h2>Error insertion preferences</h2>
          <p>Error frequency</p>
          <div className="error-frequency">
            {[
              { label: 'Off', value: 0 },
              { label: 'Low', value: 0.1 },
              { label: 'Medium', value: 0.2 },
              { label: 'High', value: 0.5 },
            ].map((option) => (
              <button
                key={option.label}
                type="button"
                className="error-frequency-btn"
                aria-pressed={errorSettings.errorFrequency === option.value}
                onClick={() =>
                  setErrorSettings({
                    ...errorSettings,
                    errorEnabled: option.value > 0,
                    errorFrequency: option.value,
                  })
                }
              >
                {option.label}
              </button>
            ))}
          </div>
          <p className="error-description">
            {errorSettings.errorEnabled
              ? `Errors may be inserted into approximately ${Math.round(
                  errorSettings.errorFrequency * 100
                )}% of AI responses.`
              : 'No intentional errors will be inserted.'}
          </p>
          <div className="form-check form-switch">
            <input
              id="highlight-errors"
              className="form-check-input"
              type="checkbox"
              checked={highlightErrors}
              onChange={(e) => setHighlightErrors(e.target.checked)}
            />
            <label
              className="form-check-label"
              htmlFor="highlight-errors"
            >
              Highlight messages with an inserted error
            </label>
          </div>
        </div>
        <div className="error-column">
          <h2>What error insertion looks like</h2>
          <div className="error-example-message">
            <strong>KAITE</strong>
            <p>
              The capital of France is{' '}
              {highlightErrors ? <mark>Berlin</mark> : 'Berlin'}.
            </p>
          </div>

          <div className="error-example-user">
            <strong>You</strong>
            <p>Isn&apos;t the capital of France Paris?</p>
          </div>

          <div className="error-example-feedback">
            <strong>Nice catch!</strong>
            <p>You found the inserted error. Paris is the correct answer.</p>
          </div>
        </div>
      </div>
      <div className="error-actions">
        {/* Return to the main dashboard. */}
        <button
          type="button"
          className="error-btn-secondary"
          onClick={() => screenSetter(1)}
        >
          Back to Dashboard
        </button>
        <button
          type="button"
          className="error-btn-primary"
          onClick={() => setShowAIConversation(true)}
        >
          Start Reflection Conversation with Error Insertion
        </button>
      </div>
    </div>
  );
}
export default ErrorInsertionModeScreen;