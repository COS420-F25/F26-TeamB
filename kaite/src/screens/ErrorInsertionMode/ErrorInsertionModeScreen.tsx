import React from 'react';
import './ErrorInsertionModeScreen.css';
import { WeflectFlow } from '../../WeFlectComponents/react/WeflectFlow';
import { createWeflectServer } from '../../WeFlectComponents/server/weflectServer';
import { injectError, InjectedResponse } from '../../components/ErrorInsertionMode/errorInjector';
import { evaluate, DetectionResult } from '../../components/ErrorInsertionMode/errorDetector';
import ErrorSettingsCard, {
  ErrorSettings,
  defaultErrorSettings,
} from '../../components/ErrorInsertionMode/ErrorSettingsCard';

// Allows the user to return to the main dashboard.
interface ErrorInsertionModeScreenProps {
  screenSetter: React.Dispatch<React.SetStateAction<number>>;
}

// Example responses that can have factual errors inserted.
const practiceResponses = [
  'The capital of France is Paris.',
  'Earth is the third planet from the Sun.',
  'Water boils at 100 degrees Celsius at sea level.',
];

const practiceServer = createWeflectServer();

function ErrorInsertionModeScreen({
  screenSetter,
}: ErrorInsertionModeScreenProps): React.JSX.Element {
  // Store the practice response and whether the answer is visible.
  const [response, setResponse] = React.useState<InjectedResponse | null>(null);
  const [showAnswer, setShowAnswer] = React.useState(false);
  const [showAIConversation, setShowAIConversation] = React.useState(false);

  // The user's guess and the detector's verdict on it.
  const [userGuess, setUserGuess] = React.useState('');
  const [detection, setDetection] = React.useState<DetectionResult | null>(null);

  // User-adjustable error settings and whether the settings card is open.
  const [errorSettings, setErrorSettings] =
    React.useState<ErrorSettings>({
      ...defaultErrorSettings,
      errorFrequency: 0.2,
    });
  const [showSettings, setShowSettings] = React.useState(false);
  const [highlightErrors, setHighlightErrors] = React.useState(false);

  // Pick a random response and insert a factual error.
  const startPractice = (): void => {
    const originalText =
      practiceResponses[Math.floor(Math.random() * practiceResponses.length)];

    // Map the user's error settings onto the injector's Settings shape.
    const result = injectError(originalText, {
      enabled: errorSettings.errorEnabled,
      frequency: errorSettings.errorFrequency,
      allowedTypes: errorSettings.errorTypes,
    });

    setResponse(result);
    setShowAnswer(false);
    setUserGuess('');
    setDetection(null);
  };

  // Check the user's guess against the inserted error.
  const handleUserInput = (input: string): void => {
    if (!response?.error) {
      return;
    }
    setDetection(evaluate(input, response.error));
  };

  // Store new settings and close the card.
  const handleSaveSettings = (settings: ErrorSettings): void => {
    setErrorSettings(settings);
    setShowSettings(false);
  };
  // Switch to the reflection flow when the user starts a conversation.
  if (showAIConversation) {
    return (
      <WeflectFlow
        server={practiceServer}
        practiceMode={true}
        errorFrequency={errorSettings.errorEnabled ? errorSettings.errorFrequency : 0}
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

        {/* Start a new practice question. */}
        <button
          type="button"
          className="error-btn-secondary"
          onClick={startPractice}
        >
          Generate Practice Response
        </button>

        <button
          type="button"
          className="error-btn-primary"
          onClick={() => setShowAIConversation(true)}
        >
          Start Reflection Conversation with Error Insertion
        </button>
      </div>
      {/* Show the response after the user starts practicing. */}
      {response && (
        <div className="card mt-4">
          <div className="card-body">
            <h5>AI Response</h5>
            <p>{response.text}</p>

            {/* Let the user describe the mistake they found. */}
            {response.error ? (
              <div className="mb-3">
                <label htmlFor="user-guess" className="form-label">
                  What&apos;s wrong with this response?
                </label>
                <textarea
                  id="user-guess"
                  className="form-control"
                  rows={2}
                  value={userGuess}
                  onChange={(e) => setUserGuess(e.target.value)}
                  placeholder="Describe the error and, if you can, the correct answer."
                />
                <button
                  type="button"
                  className="btn btn-primary mt-2"
                  disabled={!userGuess.trim()}
                  onClick={() => handleUserInput(userGuess)}
                >
                  Submit Guess
                </button>
              </div>
            ) : (
              <p className="text-muted">
                No error was inserted into this response.
              </p>
            )}

            {/* Show whether the user caught the error. */}
            {detection && (
              <div
                className={`alert ${
                  detection.caught ? 'alert-success' : 'alert-warning'
                }`}
                role="status"
              >
                <strong>{detection.caught ? 'Caught!' : 'Not yet.'}</strong>{' '}
                {detection.feedback}{' '}
                <small className="text-muted">
                  (confidence: {Math.round(detection.confidence * 100)}%)
                </small>
              </div>
            )}

            {/* Let the user check the inserted error. */}
            <button
              type="button"
              className="btn btn-outline-primary"
              onClick={() => setShowAnswer(true)}
            >
              Reveal Error
            </button>

            {/* Show the correct answer when requested. */}
            {showAnswer && (
              <div className="mt-3">
                {response.error ? (
                  <>
                    <p>
                      <strong>Incorrect text:</strong>{' '}
                      {response.error.alteredText}
                    </p>
                    <p>
                      <strong>Correct text:</strong>{' '}
                      {response.error.originalText}
                    </p>
                    <p>{response.error.explanation}</p>
                  </>
                ) : (
                  <p>No error was inserted.</p>
                )}

                {/* After the reveal, let the user tune the next round. */}
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => setShowSettings(true)}
                >
                  Change Error Settings
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Settings card pops up over the screen. */}
      {showSettings && (
        <ErrorSettingsCard
          settings={errorSettings}
          onSave={handleSaveSettings}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
}
export default ErrorInsertionModeScreen;