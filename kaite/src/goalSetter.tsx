// KAIte/react/components/framing/CustomNote.tsx
//
// Optional free-text note about how the conversation should go.

import { useId,useState } from "react";
import { CUSTOM_MAX_CHARS } from "./Logic/framingIndex";

export interface CustomNoteProps {
  value: string;
  onChange: (value: string) => void;
}

export function CustomNote({ value, onChange }: CustomNoteProps) {
  const id = useId();
  const [goals, setGoals] = useState<string[]>([]);
  
  function AddGoal() {
    if (goals.length < 3){
        setGoals([...goals,value]);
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
    <section className="panel soft framing-custom">
      <label htmlFor={id}>
        <strong>What do you want to walk away with? KAIte will keep these in mind during the reflection and check in on them before wrapping up. Add up to 3.</strong> (optional)
      </label>
      {/* The server trims to the same limit (normalizeFraming). */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      {goals.map((item) => (
        //Set goals display and delete goal button
        <div key={item} style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <div className="btn ghost" key={item}>{item}</div>
            <button className="btn ghost" onClick={ () => DeleteGoal(item)}>x</button>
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
