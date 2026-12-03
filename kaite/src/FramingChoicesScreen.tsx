// KAIte/react/screens/FramingScreen.tsx
//
// Full "How should this conversation go?" page: six 1-5 scales and an optional
// note that set the agent's stance. Set once, before the chat starts.

import { useState } from "react";
import { FRAMING_DIMENSIONS, FramingDimensionId, FramingPreferences, DEFAULT_DURATION } from "./Logic/framingIndex";
import { GoalSetter } from "./goalSetter";
import { LikertRow } from "./framingChoices";
import { Screen } from "./framingChoicesScreenWrapper";
import { TimerSetter } from "./timerSetter";

export interface FramingChoicesScreenProps {
  /** Called with the chosen preferences when the student begins the reflection. */
  onStart: (framing: FramingPreferences) => void;
  /** True while the session is being created: the button is disabled. */
  busy?: boolean;
  onBack: () => void;
  active?: boolean;
}

type Levels = Record<FramingDimensionId, number>;

// Default to the neutral midpoint so a student who skips a question expresses
// "no preference" rather than an extreme.
const NEUTRAL = 2;
const initialLevels = (): Levels =>
  Object.fromEntries(FRAMING_DIMENSIONS.map((d) => [d.id, NEUTRAL])) as Levels;

export function FramingChoicesScreen({ onStart, busy = false, onBack, active }: FramingChoicesScreenProps) {
  const [levels, setLevels] = useState<Levels>(initialLevels);
  const [goals, setGoals] = useState<string[]>([]);
  const [durationMinutes, setDurationMinutes] = useState(DEFAULT_DURATION);

const start = () => {
  const prefs: FramingPreferences = { ...levels, durationMinutes };   
  if (goals.length > 0) prefs.goals = goals;                         
  onStart(prefs);
};

  return (
    <Screen id="s-framing" active={active}>
      <p className="eyebrow">Before we talk</p>
      <h1>How should this conversation go?</h1>
      <p className="standfirst">
        Set the stance you want KAIte to take. There are no right answers — these choices shape the tone, depth, and
        scope of the reflection, and the agent will follow them.
      </p>

  <GoalSetter goals={goals} onGoalsChange={setGoals} />

  <TimerSetter value={durationMinutes} onChange={setDurationMinutes} />

      <div className="framing-rows">
        {FRAMING_DIMENSIONS.map((dim) => (
          <LikertRow
            key={dim.id}
            dimension={dim}
            value={levels[dim.id]}
            onChange={(level) => setLevels((prev) => ({ ...prev, [dim.id]: level }))}
          />
        ))}
      </div>


      <div className="actions">
        <button className="btn ghost" onClick={onBack}>
          Back
        </button>
        <button className="btn primary" disabled={busy} onClick={start}>
          {busy ? "Starting…" : "Begin the reflection"}
        </button>
      </div>
    </Screen>
  );
}