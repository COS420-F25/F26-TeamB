import Anthropic from "@anthropic-ai/sdk";

/**
 * Describes an error suggested by the AI.
 */
export interface SuggestedError {
  originalText: string;
  alteredText: string;
  explanation: string;
}

/**
 * Uses AI to suggest an error based on a reflection response.
 */
export async function suggestError(
  client: Anthropic,
  model: string,
  text: string
): Promise<SuggestedError | undefined> {
  const response = await client.messages.create({
    model,
    max_tokens: 512,
    system:
      "You are an educational error insertion agent. " +
      "Select one factual detail from the provided response " +
      "and suggest a plausible but incorrect replacement. " +
      "Return only JSON with originalText, alteredText, " +
      "and explanation. The originalText must appear exactly " +
      "in the response. Avoid sensitive or harmful changes. " +
      "Return null if no suitable detail exists.",
    messages: [{ role: "user", content: text }],
  });

  const content = response.content.find(
    (block) => block.type === "text"
  );

  if (!content || content.type !== "text") {
    return undefined;
  }

  try {
    const result = JSON.parse(content.text);

    if (
      !result ||
      typeof result.originalText !== "string" ||
      typeof result.alteredText !== "string" ||
      typeof result.explanation !== "string" ||
      !result.originalText.trim() ||
      !result.alteredText.trim() ||
      result.originalText === result.alteredText ||
      !text.includes(result.originalText)
    ) {
      return undefined;
    }

    return result;
  } catch {
    return undefined;
  }
}