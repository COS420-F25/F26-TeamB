// src/screens/reflctionsummary/reflection.ts

import type { ConversationLog, ReflectionSummary } from "../../WeFlectComponents";
import { summarize } from "./Summarize";

export class ReflectionController {
    public async generateSummary(log: ConversationLog): Promise<ReflectionSummary> {
        return await summarize(log);
    }
}