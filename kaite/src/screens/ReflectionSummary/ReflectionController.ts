// src/screens/ReflectionSummary/ReflectionController.ts
// Builds the summary from the REDACTED logs; never pass the raw upload.

import type { ConversationLog, ReflectionSummary } from "../../WeFlectComponents";
import { summarize } from "./Summarize";

export class ReflectionController {
    public generateSummary(log: ConversationLog): ReflectionSummary {
        return summarize(log);
    }
}