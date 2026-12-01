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


//Creating the evaluate function
export function evaluate(userInput: string, error: InjectedError): DetectionResult{
    //NULL CASE
    if (!userInput || !userInput.trim()){
        return{
            caught: false,
            confidence: 0,
            feedback: "No response yet. Read the answer and describe anything that looks off."
        }
    }



    return {caught, confidence, feedback};
}

