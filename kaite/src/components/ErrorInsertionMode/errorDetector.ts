import { InjectedError } from './errorInjector'


// Result of checking a users reply against an injected error
export interface DetectionResult {
    caught: boolean; //Did the user ACTUALLY identify the error
    confidence: number; //how strongly the users input indicates it was caught
    feedback: string; //String message to show in the reveal panel
}

//Creating filler words that carry no signal, generated using agent
const STOPWORDS = new Set([
  'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'been', 'of', 'to', 'in',
  'on', 'at', 'for', 'from', 'by', 'with', 'and', 'or', 'it', 'its', 'this',
  'that', 'these', 'those', 'as', 'than', 'then', 'so', 'i', 'you', 'we',
]);

//And user typing flags, that also indicate a problem or correct, also generated with an agent
const FLAG_PATTERN =
  /\b(wrong|incorrect|error|mistake|mistaken|false|untrue|inaccurate|not (true|right|correct|accurate)|isn't|aren't|doesn't|didn't|wasn't|actually|should (be|say|read)|supposed to|typo|made up|fabricated|hallucinat\w*|doesn't (seem|look) right)\b/;

//Going to need to make thresholds of terms that users must supply to hit to discover the error
const CAUGHT_CORRECT_THRESHOLD = 0.5; //amt of correct terms supplied in flagging
const CAUGHT_FALSE_THRESHOLD = 0.5; //amt of incorrect terms supplied in flagging

//Most likely need to make a token function(CAN LOOK THIS UP ONLINE OR GENERATE)
function tokenize(text: string): string[] {
  const normalized = text.toLowerCase().replace(/[\u2018\u2019]/g, "'");
  const tokens = normalized.match(/[a-z0-9]+(?:\.[0-9]+)?/g) ?? [];
  return tokens.filter((t) => !STOPWORDS.has(t));
}

/** Multiset difference: tokens in `a` that do not appear (as often) in `b`. */
function tokenDiff(a: string[], b: string[]): string[] {
  const counts = new Map<string, number>();
  for (const t of b) counts.set(t, (counts.get(t) ?? 0) + 1);

  const result: string[] = [];
  for (const t of a) {
    const remaining = counts.get(t) ?? 0;
    if (remaining > 0) counts.set(t, remaining - 1);
    else result.push(t);
  }
  return result;
}

/** Fraction of `needles` that appear in `haystack` (0 if there are no needles). */
function coverage(needles: string[], haystack: Set<string>): number {
  if (needles.length === 0) return 0;
  const unique = Array.from(new Set(needles));
  return unique.filter((n) => haystack.has(n)).length / unique.length;
}

const clamp01 = (n: number): number => Math.min(1, Math.max(0, n));
const round2 = (n: number): number => Math.round(n * 100) / 100;


/** True if the user's wording signals "something is wrong" (e.g. "incorrect", "should be"). */
function hasFlag(userInput: string): boolean {
  return FLAG_PATTERN.test(userInput.toLowerCase().replace(/[\u2018\u2019]/g, "'"));
}

/**
 * The injector can legitimately return no error (frequency < 1, errors disabled,
 * or no supported fact in the text). Nothing can be "caught" in that case, so
 * just tell the user whether their instinct was right.
 */
function evaluateNoError(userInput: string): DetectionResult {
  return {
    caught: false,
    confidence: 0,
    feedback: hasFlag(userInput)
      ? 'No error was inserted in this response, so there was nothing to catch. Double-check a claim before calling it wrong.'
      : 'No error was inserted in this response, and you did not flag one. Well judged.',
  };
}

//Creating the evaluate function
// `error` is undefined when the injector left the response untouched.
export function evaluate(userInput: string, error?: InjectedError): DetectionResult{
    //NULL CASE
    if (!userInput || !userInput.trim()){
        return{
            caught: false,
            confidence: 0,
            feedback: "No response yet. Read the answer and describe anything that looks off."
        }
    }
    if (!error) {
        return evaluateNoError(userInput);
    }
    const inputTokens = new Set(tokenize(userInput));
    const originalTokens = tokenize(error.originalText);
    const alteredTokens = tokenize(error.alteredText);

    const correctTerms = tokenDiff(originalTokens, alteredTokens); // what it should have said
    const wrongTerms = tokenDiff(alteredTokens, originalTokens); // what the injector changed it to

    const correction = coverage(correctTerms, inputTokens);

    // If the diff is empty (e.g. a reordering), fall back to overlap with the whole altered sentence.
    const mention =
        wrongTerms.length > 0
        ? coverage(wrongTerms, inputTokens)
        : coverage(alteredTokens, inputTokens) >= 0.6
            ? 1
            : 0;

    const flagged = hasFlag(userInput);

    const score = clamp01(0.6 * correction + 0.25 * mention + 0.15 * (flagged ? 1 : 0));

    const caught =
        correction >= CAUGHT_CORRECT_THRESHOLD ||
        (mention >= CAUGHT_FALSE_THRESHOLD && flagged);

    const confidence = round2(caught ? Math.max(0.6, score) : Math.min(0.49, score));



    return {caught, confidence, feedback: buildFeedback(caught, correction, mention, flagged, error)};
}

//buildFeedback() to give back to user
function buildFeedback(caught: boolean, correction: number, mention: number, flagged: boolean, error: InjectedError,): string {
  const detail = error.explanation ? ` ${error.explanation}` : '';

  if (caught) {
    if (correction >= CAUGHT_CORRECT_THRESHOLD) {
      return `Nice catch! You spotted the ${error.type} error and supplied the correct information.${detail}`;
    }
    return `Good catch! You flagged the incorrect claim, though you could also state the correct answer.${detail}`;
  }

  if (flagged && mention === 0 && correction === 0) {
    return `You sensed something was off, but didn't point to what. The AI changed "${error.originalText}" to "${error.alteredText}".${detail}`;
  }

  if (mention > 0) {
    return `You referenced the right part of the response but didn't say it was wrong. The correct version was "${error.originalText}".${detail}`;
  }

  return `This one slipped through. The AI changed "${error.originalText}" to "${error.alteredText}".${detail}`;
}
