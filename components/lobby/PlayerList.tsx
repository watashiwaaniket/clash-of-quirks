// components/lobby/PlayerList.tsx

interface Player {
  id: string;
  name: string;
  avatarPrompt: string | null;
  avatarEmoji: string;
  stance: string;
  isHost: boolean;
}

interface PlayerListProps {
  players: Player[];
  activePlayerId: string;
}

export default function PlayerList({
  players,
  activePlayerId,
}: PlayerListProps) {
  return (
    <div className="flex flex-col gap-4 w-full">
      <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider text-left">
        Joined Players ({players.length})
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {players.map((player) => {
          const isYou = player.id === activePlayerId;
          const hasCustomized = !!player.avatarPrompt;
          const hasStance = player.stance !== "pending";

          return (
            <div
              key={player.id}
              className={`flex items-center gap-3 p-4 rounded-2xl transition-all ${
                isYou
                  ? "bg-slate-900/60 border border-slate-500/20 shadow-md shadow-black/20"
                  : "bg-slate-950/30 border border-white/5"
              }`}
            >
              <div className="text-3xl filter drop-shadow-md shrink-0">
                {player.avatarEmoji || "🤖"}
              </div>

              <div className="flex flex-col text-left overflow-hidden w-full">
                <div className="flex items-center gap-1.5 overflow-hidden">
                  <span className="text-sm font-bold text-white truncate max-w-[120px]">
                    {player.name}
                  </span>
                  {isYou && (
                    <span className="px-1.5 py-0.5 text-[9px] font-semibold text-slate-400 bg-white/5 rounded">
                      You
                    </span>
                  )}
                  {player.isHost && (
                    <span className="px-1.5 py-0.5 text-[9px] font-semibold text-yellow-400/90 bg-yellow-400/10 rounded">
                      Host
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap gap-1 mt-1 text-[11px]">
                  <span
                    className={`font-semibold ${
                      hasCustomized ? "text-green-400" : "text-amber-400/80"
                    }`}
                  >
                    {hasCustomized ? "✓ Avatar Ready" : "✏ Customizing..."}
                  </span>
                  <span className="text-slate-600 font-bold">•</span>
                  {hasStance ? (
                    <span
                      className={`font-semibold ${
                        player.stance === "in-favour"
                          ? "text-emerald-400"
                          : "text-rose-400"
                      }`}
                    >
                      {player.stance === "in-favour" ? "👍 Pro" : "👎 Anti"}
                    </span>
                  ) : (
                    <span className="text-slate-500 italic">No stance yet</span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
