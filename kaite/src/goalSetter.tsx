// kaite/src/goalSetter.tsx
//
// Optional free-text note about how the conversation should go.

import { useId,useState } from "react";
import { CUSTOM_MAX_CHARS } from "./Logic/framingIndex";

export interface GoalSetterProps {
  value: string;
  onChange: (value: string) => void;
}

export function GoalSetter({ value, onChange }: GoalSetterProps) {
  const id = useId();
  const [goals, setGoals] = useState<string[]>([]);
  const suggestedGoals = [
    "Spot when I lean on AI most",
    "Pick one habit to change",
    "See if AI is replacing my own thinking",
    "Plan AI use for an upcoming assignment",
    "Understand why I reach for AI",
  ]
  
  function AddGoal() {
    if (goals.length < 3){
        setGoals([...goals,value]);
        onChange('In your own words…');
    }
  }

  function SuggestedAddGoal(egg: string) {
    if (goals.length < 3){
        setGoals([...goals,egg]);
    }
  }

  function MaxGoalsReached(){
    if (goals.length === 3){
        return "Max goals reached"
    }
  }

  function DeleteGoal(item: string){
    setGoals(goals.filter((goal) => goal !== item));
  }
  
  return (
    <section className="panel framing-custom" data-testid="goalSetter">
      <label htmlFor={id}>
        <strong>What do you want to walk away with? KAIte will keep these in mind during the reflection and check in on them before wrapping up. Add up to 3.</strong> (optional)
      </label>
      <div className="suggested-goal">
        {suggestedGoals.map((egg) => (
          //Set goals displayed and delete goal button
        <button className="btn ghost pill" onClick={ () => SuggestedAddGoal(egg)}>
            <span key={egg}>{egg}</span>
        </button>
        ))}
      </div>
      {/* The server trims to the same limit (normalizeFraming). */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      {goals.map((item) => (
        //Set goals displayed and delete goal button
        <div key={item} style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <div className="goal" key={item}>{item}</div>
            <button className="btn ghost" onClick={ () => DeleteGoal(item)}>Remove</button>
        </div>
      ))}
      </div>
      <textarea
        id={id}
        rows={2}
        maxLength={CUSTOM_MAX_CHARS}
        placeholder="In your own words…"
        value={value}
        onChange={(e) => onChange(e.currentTarget.value)}
      />
      <button className="btn ghost" onClick={ () => AddGoal()}>Add</button>
      <div>
        {MaxGoalsReached()}
      </div>
    </section>
  );
}
