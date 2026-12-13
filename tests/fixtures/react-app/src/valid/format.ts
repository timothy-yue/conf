// No React import here, so the React rules have nothing to say.
export type Tone = "neutral" | "positive" | "negative";

const MAX_WORDS = 3;

export function describeTone(tone: Tone): string {
  switch (tone) {
    case "neutral":
      return "No change";
    case "positive":
      return "Trending up";
    case "negative":
      return "Trending down";
  }
}

export function firstWords(sentence: string): string[] {
  // TODO(#12): split on any whitespace, not only spaces.
  const words = sentence.split(" ");
  const hasMore = words.length > MAX_WORDS;

  return hasMore ? words.slice(0, MAX_WORDS) : words;
}
