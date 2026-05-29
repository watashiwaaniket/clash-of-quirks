// components/debate/DebateStage.tsx

"use client";

import { useEffect, useState, useRef } from "react";
import { saveRoundMessage, moveToVotingPhase } from "@/actions/game";

interface Player {
  id: string;
  name: string;
  avatarPrompt: string | null;
  avatarEmoji: string;
  stance: "in-favour" | "not-in-favour" | string;
  isHost: boolean;
}

interface Round {
  id: string;
  roundNumber: number;
  avatar1Message: string | null;
  avatar2Message: string | null;
}

interface DebateStageProps {
  roomId: string;
  players: Player[];
  rounds: Round[];
  topic: string;
  isHost: boolean;
  onTransitionToVoting: () => void;
}

// Typewriter component for premium local animation
function TypewriterBubble({ text, isLeft }: { text: string; isLeft: boolean }) {
  const [displayedText, setDisplayedText] = useState("");
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    setDisplayedText("");
    let currentIdx = 0;
    const words = text.split(" ");
    
    if (timerRef.current) clearInterval(timerRef.current);
    
    timerRef.current = setInterval(() => {
      if (currentIdx < words.length) {
        setDisplayedText((prev) => (prev ? prev + " " + words[currentIdx] : words[currentIdx]));
        currentIdx++;
      } else {
        if (timerRef.current) clearInterval(timerRef.current);
      }
    }, 80); // Smooth typewriter reveal

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [text]);

  return (
    <div
      className={`p-5 rounded-3xl max-w-[85%] text-sm leading-relaxed shadow-lg transition-all duration-300 ${
        isLeft
          ? "bg-slate-900/60 border border-slate-500/20 text-slate-100 rounded-tl-none self-start"
          : "bg-teal-950/40 border border-teal-500/20 text-slate-100 rounded-tr-none self-end"
      }`}
    >
      <p>{displayedText}</p>
    </div>
  );
}

export default function DebateStage({
  roomId,
  players,
  rounds,
  topic,
  isHost,
  onTransitionToVoting
}: DebateStageProps) {
  const [activeRoundIdx, setActiveRoundIdx] = useState(0);
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamedText, setStreamedText] = useState("");
  const [turn, setTurn] = useState<"avatar1" | "avatar2" | null>(null);
  const debateContainerEndRef = useRef<HTMLDivElement>(null);
  const streamingTurnRef = useRef<{ roundIdx: number, turn: string } | null>(null);

  // Extract primary debaters
  const [debater1, debater2] = players;

  // Auto-scroll to bottom of debate
  useEffect(() => {
    debateContainerEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [rounds, streamedText, isStreaming]);

  // Main game loop (only handled by Host to avoid duplicate requests)
  useEffect(() => {
    if (!isHost || isStreaming || !debater1 || !debater2) return;

    // Find the current active round
    let currentRoundIdx = -1;
    let currentTurn: "avatar1" | "avatar2" | null = null;

    for (let i = 0; i < rounds.length; i++) {
      const r = rounds[i];
      if (!r.avatar1Message || r.avatar1Message.trim() === "") {
        currentRoundIdx = i;
        currentTurn = "avatar1";
        break;
      }
      if (!r.avatar2Message || r.avatar2Message.trim() === "") {
        currentRoundIdx = i;
        currentTurn = "avatar2";
        break;
      }
    }

    if (currentRoundIdx !== -1 && currentTurn) {
      // Prevent Strict Mode duplicate API calls
      if (
        streamingTurnRef.current?.roundIdx === currentRoundIdx &&
        streamingTurnRef.current?.turn === currentTurn
      ) {
        return;
      }
      streamingTurnRef.current = { roundIdx: currentRoundIdx, turn: currentTurn };
    }

    if (currentRoundIdx === -1) {
      // All rounds filled, move to voting phase
      const handleVotingPhase = async () => {
        setIsStreaming(true);
        try {
          await moveToVotingPhase(roomId);
          onTransitionToVoting();
        } catch (err) {
          console.error("Failed to move to voting phase", err);
        } finally {
          setIsStreaming(false);
        }
      };
      handleVotingPhase();
      return;
    }

    setTurn(currentTurn);
    setActiveRoundIdx(currentRoundIdx);

    // Run the actual streaming call
    const triggerStream = async () => {
      setIsStreaming(true);
      setStreamedText("");

      const activeRound = rounds[currentRoundIdx];
      let opponentLastMessage: string | null = null;

      if (currentTurn === "avatar2") {
        opponentLastMessage = activeRound.avatar1Message;
      } else if (currentRoundIdx > 0) {
        opponentLastMessage = rounds[currentRoundIdx - 1].avatar2Message;
      }

      const activeDebater = currentTurn === "avatar1" ? debater1 : debater2;
      const opponent = currentTurn === "avatar1" ? debater2 : debater1;

      try {
        const response = await fetch("/api/debate/stream", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            personality: activeDebater.avatarPrompt,
            topic,
            stance: activeDebater.stance,
            opponentName: opponent.name,
            opponentLastMessage,
            roundNum: currentRoundIdx + 1,
            totalRounds: rounds.length
          })
        });

        if (!response.ok) throw new Error("Failed to connect to debate stream API");

        const reader = response.body?.getReader();
        const decoder = new TextDecoder();
        let fullMessageText = "";

        while (reader) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value, { stream: true });
          
          // Clean data stream prefixes if any
          const cleanChunk = chunk.replace(/^[0-9]:"/g, "").replace(/"$/g, "").replace(/\\n/g, "\n");
          fullMessageText += cleanChunk;
          setStreamedText(fullMessageText);
        }

        if (!fullMessageText.trim()) {
          throw new Error("Empty message generated by AI");
        }

        // Save streaming result in database
        await saveRoundMessage(activeRound.id, currentTurn!, fullMessageText);
      } catch (err) {
        console.error("Streaming error", err);
        // Fallback write if Gemini fails
        const fallbackText = currentTurn === "avatar1" 
          ? "As a committed advocate, I stand strongly by my stance, and no counter-point can change that!"
          : "My opponent fails to see the comedic genius of my side. My arguments are absolutely unassailable!";
        await saveRoundMessage(activeRound.id, currentTurn!, fallbackText);
      } finally {
        setIsStreaming(false);
        setStreamedText("");
        setTurn(null);
        streamingTurnRef.current = null;
      }
    };

    triggerStream();
  }, [rounds, isHost, isStreaming, debater1, debater2, topic, roomId, onTransitionToVoting]);

  // Guest visual tracking
  useEffect(() => {
    if (isHost) return;

    // Detect whose turn it is based on DB state
    let activeTurn: "avatar1" | "avatar2" | null = null;
    let roundIdx = 0;

    for (let i = 0; i < rounds.length; i++) {
      const r = rounds[i];
      if (!r.avatar1Message) {
        activeTurn = "avatar1";
        roundIdx = i;
        break;
      }
      if (!r.avatar2Message) {
        activeTurn = "avatar2";
        roundIdx = i;
        break;
      }
    }

    setTurn(activeTurn);
    setActiveRoundIdx(roundIdx);
  }, [rounds, isHost]);

  if (!debater1 || !debater2) {
    return <div className="text-white text-center py-20 font-medium">Setting up debate podiums...</div>;
  }

  return (
    <div className="flex flex-col gap-6 w-full max-w-4xl p-6 md:p-8 rounded-3xl liquid-glass text-left">
      {/* Stage Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-white/5 gap-3">
        <div className="flex flex-col">
          <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Debate Arena Stage</span>
          <h2 className="text-lg font-bold text-white leading-snug">{topic}</h2>
        </div>
        <div className="px-4 py-1.5 rounded-full text-xs font-bold bg-white/5 border border-white/10 text-slate-300 self-start shrink-0">
          🏆 Round {Math.min(activeRoundIdx + 1, rounds.length)} / {rounds.length}
        </div>
      </div>

      {/* Roster & Avatar Profiles */}
      <div className="grid grid-cols-2 gap-4 pb-4 border-b border-white/5">
        {/* Debater 1 */}
        <div className="flex items-center gap-3">
          <span className="text-4xl filter drop-shadow-md">{debater1.avatarEmoji}</span>
          <div className="flex flex-col overflow-hidden">
            <span className="text-sm font-bold text-white truncate">{debater1.name}</span>
            <span className="text-[10px] font-bold text-green-400 uppercase tracking-wide">
              👍 IN FAVOUR
            </span>
          </div>
        </div>

        {/* Debater 2 */}
        <div className="flex items-center gap-3 justify-end text-right">
          <div className="flex flex-col overflow-hidden">
            <span className="text-sm font-bold text-white truncate">{debater2.name}</span>
            <span className="text-[10px] font-bold text-rose-400 uppercase tracking-wide">
              👎 NOT IN FAVOUR
            </span>
          </div>
          <span className="text-4xl filter drop-shadow-md">{debater2.avatarEmoji}</span>
        </div>
      </div>

      {/* Transcript Board */}
      <div className="flex flex-col gap-5 h-[350px] overflow-y-auto pr-2 py-2">
        {rounds.map((round, idx) => {
          const isCurrent = idx === activeRoundIdx;
          const showAvatar1 = round.avatar1Message;
          const showAvatar2 = round.avatar2Message;

          return (
            <div key={round.id} className="flex flex-col gap-4">
              {/* Divider / Round Badge */}
              {(showAvatar1 || showAvatar2) && (
                <div className="text-center">
                  <span className="px-2.5 py-0.5 text-[9px] font-bold text-slate-500 bg-white/5 rounded-full uppercase tracking-wider">
                    Round {round.roundNumber}
                  </span>
                </div>
              )}

              {/* Avatar 1 bubble */}
              {showAvatar1 && (
                <div className="flex flex-col items-start gap-1">
                  <span className="text-[10px] font-semibold text-slate-400 px-1">{debater1.name}</span>
                  <TypewriterBubble text={round.avatar1Message!} isLeft={true} />
                </div>
              )}

              {/* Avatar 2 bubble */}
              {showAvatar2 && (
                <div className="flex flex-col items-end gap-1">
                  <span className="text-[10px] font-semibold text-slate-400 px-1">{debater2.name}</span>
                  <TypewriterBubble text={round.avatar2Message!} isLeft={false} />
                </div>
              )}
            </div>
          );
        })}

        {/* Live typing / streaming render */}
        {turn === "avatar1" && (isStreaming || !isHost) && (
          <div className="flex flex-col items-start gap-1">
            <span className="text-[10px] font-semibold text-slate-400 px-1">{debater1.name}</span>
            {isHost && streamedText ? (
              <div className="p-5 rounded-3xl max-w-[85%] text-sm leading-relaxed shadow-lg bg-slate-900/60 border border-slate-500/20 text-slate-100 rounded-tl-none self-start">
                <p>{streamedText}</p>
              </div>
            ) : (
              <div className="p-4 rounded-3xl bg-slate-900/40 border border-slate-500/10 text-slate-400 rounded-tl-none self-start flex gap-1 items-center px-6">
                <span className="w-2.5 h-2.5 bg-slate-500 rounded-full typing-dot"></span>
                <span className="w-2.5 h-2.5 bg-slate-500 rounded-full typing-dot"></span>
                <span className="w-2.5 h-2.5 bg-slate-500 rounded-full typing-dot"></span>
              </div>
            )}
          </div>
        )}

        {turn === "avatar2" && (isStreaming || !isHost) && (
          <div className="flex flex-col items-end gap-1">
            <span className="text-[10px] font-semibold text-slate-400 px-1">{debater2.name}</span>
            {isHost && streamedText ? (
              <div className="p-5 rounded-3xl max-w-[85%] text-sm leading-relaxed shadow-lg bg-teal-950/40 border border-teal-500/20 text-slate-100 rounded-tr-none self-end">
                <p>{streamedText}</p>
              </div>
            ) : (
              <div className="p-4 rounded-3xl bg-teal-950/20 border border-teal-500/10 text-slate-400 rounded-tr-none self-end flex gap-1 items-center px-6">
                <span className="w-2.5 h-2.5 bg-teal-500 rounded-full typing-dot"></span>
                <span className="w-2.5 h-2.5 bg-teal-500 rounded-full typing-dot"></span>
                <span className="w-2.5 h-2.5 bg-teal-500 rounded-full typing-dot"></span>
              </div>
            )}
          </div>
        )}

        <div ref={debateContainerEndRef} />
      </div>

      {/* Arena Footer Status */}
      <div className="mt-2 pt-4 border-t border-white/5 flex items-center justify-between text-[11px] text-slate-400">
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
          <span>
            {turn === "avatar1"
              ? `${debater1.name}'s avatar is arguing...`
              : turn === "avatar2"
              ? `${debater2.name}'s avatar is responding...`
              : "Standby for the next debate round..."}
          </span>
        </div>
        <span className="font-semibold text-slate-500">CLASH OF QUIRKS ARENA</span>
      </div>
    </div>
  );
}
