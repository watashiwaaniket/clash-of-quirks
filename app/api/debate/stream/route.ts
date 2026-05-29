// app/api/debate/stream/route.ts

import { NextRequest } from "next/server";
import { ai, streamText } from "@/lib/ai";
import { buildAvatarSystemPrompt, buildDebateUserMessage } from "@/lib/prompts";

export async function POST(req: NextRequest) {
  try {
    const {
      personality,
      topic,
      stance,
      opponentName,
      opponentLastMessage,
      roundNum,
      totalRounds,
    } = await req.json();

    if (!personality || !topic || !stance || !opponentName) {
      return new Response(
        JSON.stringify({ error: "Missing required parameters" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    const result = streamText({
      model: ai.debate,
      system: buildAvatarSystemPrompt(personality, topic, stance, opponentName),
      messages: [
        {
          role: "user",
          content: buildDebateUserMessage(opponentLastMessage, roundNum, totalRounds),
        },
      ],
      maxOutputTokens: 150,
      temperature: 0.85, // High temperature for creative, funny banter
    });

    return new Response(result.textStream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Transfer-Encoding": "chunked",
      },
    });
  } catch (error) {
    console.error("Error in debate stream API:", error);
    return new Response(
      JSON.stringify({ error: "Failed to initialize debate stream" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}
