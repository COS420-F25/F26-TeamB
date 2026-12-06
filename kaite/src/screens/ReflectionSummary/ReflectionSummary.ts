// src/screens/ReflectionSummary/ReflectionSummary.ts
//
// Number formatting for the reflection summary view. (The agent's summary
// text is built by the server: server/src/reflection.ts renderSummary.)

// Whole-percent formatting for 0..1 shares: "40%", not "0.4".
export function pct(x: number): string {
  return `${Math.round(x * 100)}%`;
}

// One decimal place for averages (e.g. prompts per conversation).
export function round(x: number): string {
  return (Math.round(x * 10) / 10).toString();
}
