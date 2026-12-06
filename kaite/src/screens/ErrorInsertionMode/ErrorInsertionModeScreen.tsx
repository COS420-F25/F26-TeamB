import React from 'react';
import './ErrorInsertionModeScreen.css';
import { WeflectFlow } from '../../WeFlectComponents/react/WeflectFlow';
import { createWeflectServer } from '../../WeFlectComponents/server/weflectServer';
import ErrorSettingsCard, {
  ErrorDifficulty,
  ErrorSettings,
  defaultErrorSettings,
} from '../../components/ErrorInsertionMode/ErrorSettingsCard';
import {
  InjectedResponse,
  Settings,
  injectError,
} from '../../components/ErrorInsertionMode/errorInjector';
import {
  DetectionResult,
  evaluate,
} from '../../components/ErrorInsertionMode/errorDetector';

// Allows the user to return to the main dashboard.
interface ErrorInsertionModeScreenProps {
  screenSetter: React.Dispatch<React.SetStateAction<number>>;
}

const practiceServer = createWeflectServer();

// Clean responses to practice on. Each contains a fact the injector can alter.
const SAMPLE_RESPONSES = [
  'The capital of France is Paris.',
  'Water boils at 100 degrees Celsius at sea level.',
  'Earth is the third planet from the Sun.',
];

// The injector's Settings has no difficulty field yet; it is passed along so
// the injector can start using it without another change here.
type InjectorSettings = Settings & { difficulty: ErrorDifficulty };

function toInjectorSettings(settings: ErrorSettings): InjectorSettings {
  return {
    enabled: settings.errorEnabled,
    frequency: settings.errorFrequency,
    allowedTypes: settings.errorTypes,
    difficulty: settings.errorDifficulty,
  };
}

// Highlights the inserted error, but only if its recorded position is valid.
function renderResponseText(
  response: InjectedResponse,
  revealed: boolean
): React.ReactNode {
  const err = response.error;
  if (
    revealed &&
    err &&
    err.endIndex > err.startIndex &&
    response.text.slice(err.startIndex, err.endIndex) === err.alteredText
  ) {
    return (
      <>
        {response.text.slice(0, err.startIndex)}
        <mark>{response.text.slice(err.startIndex, err.endIndex)}</mark>
        {response.text.slice(err.endIndex)}
      </>
    );
  }
  return response.text;
}

function ErrorInsertionModeScreen({
  screenSetter,
}: ErrorInsertionModeScreenProps): React.JSX.Element {
  const [showAIConversation, setShowAIConversation] = React.useState(false);

  // User-adjustable error settings.
  const [errorSettings, setErrorSettings] =
    React.useState<ErrorSettings>(defaultErrorSettings);
  const [showSettings, setShowSettings] = React.useState(false);
  const [highlightErrors, setHighlightErrors] = React.useState(false);

  // State for the current practice round.
  const [round, setRound] = React.useState(0);
  const [response, setResponse] = React.useState<InjectedResponse | null>(null);
  const [guess, setGuess] = React.useState('');
  const [result, setResult] = React.useState<DetectionResult | null>(null);
  const [revealed, setRevealed] = React.useState(false);

  // Start a new round using whatever settings are currently saved.
  const handleGenerate = (): void => {
    const base = SAMPLE_RESPONSES[round % SAMPLE_RESPONSES.length];
    setResponse(injectError(base, toInjectorSettings(errorSettings)));
    setRound(round + 1);
    setGuess('');
    setResult(null);
    setRevealed(false);
  };

  const handleSubmitGuess = (): void => {
    if (!response) {
      return;
    }
    // response.error is undefined when nothing was inserted this round.
    setResult(evaluate(guess, response.error));
  };

  // Switch to the reflection flow when the user starts a conversation.
  if (showAIConversation) {
    return (
      <WeflectFlow
        server={practiceServer}
        practiceMode={true}
        errorFrequency={
          errorSettings.errorEnabled ? errorSettings.errorFrequency : 0
        }
        highlightErrors={highlightErrors}
      />
    );
  }

  const roundOver = result !== null || revealed;
  const resultKind = !response?.error
    ? 'clean'
    : result?.caught
      ? 'caught'
      : 'missed';
  const resultHeading = {
    clean: 'No error this time',
    caught: 'Caught!',
    missed: 'Not yet.',
  }[resultKind];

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
              { label: 'Always', value: 1 },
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
            <label className="form-check-label" htmlFor="highlight-errors">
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

      <section className="error-practice" aria-label="Practice round">
        <div className="error-practice-header">
          <h2>Practice round</h2>
          <div className="error-practice-buttons">
            <button
              type="button"
              className="error-btn-secondary"
              onClick={() => setShowSettings(true)}
            >
              Change error settings
            </button>
            <button
              type="button"
              className="error-btn-primary"
              onClick={handleGenerate}
            >
              Generate practice response
            </button>
          </div>
        </div>

        {!response && (
          <p className="error-description">
            Generate a response, then describe anything that looks wrong
            with it.
          </p>
        )}

        {response && (
          <>
            <div className="error-response">
              <strong>KAITE</strong>
              <p>{renderResponseText(response, revealed)}</p>
            </div>

            <label htmlFor="error-guess" className="error-guess-label">
              What&apos;s wrong with this response?
            </label>
            <textarea
              id="error-guess"
              className="error-guess-input"
              value={guess}
              disabled={roundOver}
              onChange={(e) => setGuess(e.target.value)}
            />
            <div className="error-guess-actions">
              <button
                type="button"
                className="error-btn-primary"
                disabled={roundOver}
                onClick={handleSubmitGuess}
              >
                Submit guess
              </button>
              <button
                type="button"
                className="error-btn-secondary"
                disabled={revealed}
                onClick={() => setRevealed(true)}
              >
                Reveal error
              </button>
            </div>

            {result && (
              <div className={`error-result error-result--${resultKind}`}>
                <strong>{resultHeading}</strong>
                <p role="status">{result.feedback}</p>
              </div>
            )}

            {revealed && (
              <div
                className="error-reveal"
                role="region"
                aria-label="Revealed error"
              >
                {response.error ? (
                  <>
                    <p>
                      <strong>Inserted {response.error.type} error:</strong>{' '}
                      &ldquo;{response.error.originalText}&rdquo; was changed
                      to &ldquo;{response.error.alteredText}&rdquo;.
                    </p>
                    <p>{response.error.explanation}</p>
                  </>
                ) : (
                  <p>No error was inserted in this response.</p>
                )}
              </div>
            )}
          </>
        )}
      </section>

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

      {showSettings && (
        <ErrorSettingsCard
          settings={errorSettings}
          onSave={(saved) => {
            setErrorSettings(saved);
            setShowSettings(false);
          }}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
}
export default ErrorInsertionModeScreen;
