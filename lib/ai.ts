// lib/ai.ts

import { google } from "@ai-sdk/google";
import { streamText, generateObject } from "ai";

export const ai = {
  // Cheap, extremely responsive, and highly creative for rapid debate turns
  debate: google("gemini-3.5-flash"),
  // Sophisticated reasoning for scoring multi-turn transcripts objectively
  judge: google("gemini-3.5-flash"),
};

export { streamText, generateObject };
