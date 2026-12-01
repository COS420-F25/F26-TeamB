import { InjectedError } from './errorInjector'


// Result of checking a users reply against an injected error
export interface DetectionResult {
    caught: boolean; //Did the user ACTUALLY identify the error
    confidence: number; //how strongly the users input indicates it was caught
    feedback: string; //String message to show in the reveal panel
}

