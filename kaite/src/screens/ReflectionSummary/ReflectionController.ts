// src/screens/reflctionsummary/reflection.ts

import type { ConversationLog, ReflectionSummary } from "../../WeFlectComponents";
import { summarize } from "./Summarize";

export class ReflectionController {
    public generateSummary(log: ConversationLog): ReflectionSummary {
        return summarize(log);
    }
}