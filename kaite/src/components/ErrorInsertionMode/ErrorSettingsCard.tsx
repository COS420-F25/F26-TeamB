import React from 'react';
import { ErrorTypes } from './errorInjector';

export type ErrorDifficulty = 'easy' | 'medium' | 'hard';

/**
 * User-adjustable error settings (from the Settings DCD).
 * errorShowHints is intentionally not included yet.
 */
export interface ErrorSettings {
  errorEnabled: boolean;
  errorFrequency: number; // 0 to 1, chance an error is inserted
  errorDifficulty: ErrorDifficulty;
  errorTypes: string[];
}

export const defaultErrorSettings: ErrorSettings = {
  errorEnabled: true,
  errorFrequency: 1,
  errorDifficulty: 'medium',
  errorTypes: ['factual'],
};

// errorInjector.ts currently only implements factual errors, so the other
// types are shown but disabled. Add types here as the injector supports them.
const SUPPORTED_TYPES: string[] = ['factual'];

interface ErrorSettingsCardProps {
  settings: ErrorSettings;
  onSave: (settings: ErrorSettings) => void;
  onClose: () => void;
}

const capitalize = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

function ErrorSettingsCard({
  settings,
  onSave,
  onClose,
}: ErrorSettingsCardProps): React.JSX.Element {
  // Edit a draft so Cancel discards changes.
  const [draft, setDraft] = React.useState<ErrorSettings>(settings);

  // Close on Escape.
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const toggleType = (type: string): void => {
    setDraft((prev) => ({
      ...prev,
      errorTypes: prev.errorTypes.includes(type)
        ? prev.errorTypes.filter((t) => t !== type)
        : [...prev.errorTypes, type],
    }));
  };

  // Errors are enabled but nothing could be inserted.
  const noTypesSelected = draft.errorEnabled && draft.errorTypes.length === 0;

  return (
    <div
      className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
      style={{ backgroundColor: 'rgba(0, 0, 0, 0.5)', zIndex: 1050 }}
      onClick={onClose}
    >
      <div
        className="card shadow"
        style={{ width: '100%', maxWidth: '460px', maxHeight: '90vh', overflowY: 'auto' }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="error-settings-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="card-header d-flex justify-content-between align-items-center">
          <h5 id="error-settings-title" className="mb-0">
            Error Settings
          </h5>
          <button
            type="button"
            className="btn-close"
            aria-label="Close"
            onClick={onClose}
          />
        </div>

        <div className="card-body">
          {/* errorEnabled */}
          <div className="form-check form-switch mb-3">
            <input
              id="error-enabled"
              className="form-check-input"
              type="checkbox"
              role="switch"
              checked={draft.errorEnabled}
              onChange={(e) =>
                setDraft({ ...draft, errorEnabled: e.target.checked })
              }
            />
            <label className="form-check-label" htmlFor="error-enabled">
              Insert errors into AI responses
            </label>
          </div>

          {/* errorFrequency */}
          <div className="mb-3">
            <label htmlFor="error-frequency" className="form-label">
              Error frequency: {Math.round(draft.errorFrequency * 100)}%
            </label>
            <input
              id="error-frequency"
              className="form-range"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={draft.errorFrequency}
              disabled={!draft.errorEnabled}
              onChange={(e) =>
                setDraft({ ...draft, errorFrequency: Number(e.target.value) })
              }
            />
          </div>

          {/* errorDifficulty */}
          <div className="mb-3">
            <label htmlFor="error-difficulty" className="form-label">
              Difficulty
            </label>
            <select
              id="error-difficulty"
              className="form-select"
              value={draft.errorDifficulty}
              disabled={!draft.errorEnabled}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  errorDifficulty: e.target.value as ErrorDifficulty,
                })
              }
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>

          {/* errorTypes */}
          <fieldset className="mb-2" disabled={!draft.errorEnabled}>
            <legend className="form-label fs-6">Error types</legend>
            {ErrorTypes.map((type) => {
              const supported = SUPPORTED_TYPES.includes(type);
              return (
                <div className="form-check" key={type}>
                  <input
                    id={`error-type-${type}`}
                    className="form-check-input"
                    type="checkbox"
                    checked={draft.errorTypes.includes(type)}
                    disabled={!supported}
                    onChange={() => toggleType(type)}
                  />
                  <label
                    className="form-check-label"
                    htmlFor={`error-type-${type}`}
                  >
                    {capitalize(type)}
                    {!supported && (
                      <span className="text-muted"> (coming soon)</span>
                    )}
                  </label>
                </div>
              );
            })}
          </fieldset>

          {noTypesSelected && (
            <div className="text-danger small mt-2">
              Select at least one error type.
            </div>
          )}

          <p className="text-muted small mt-3 mb-0">
            Changes apply to the next practice response you generate.
          </p>
        </div>

        <div className="card-footer d-flex justify-content-end">
          <button
            type="button"
            className="btn btn-secondary me-2"
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={noTypesSelected}
            onClick={() => onSave(draft)}
          >
            Save Settings
          </button>
        </div>
      </div>
    </div>
  );
}

export default ErrorSettingsCard;