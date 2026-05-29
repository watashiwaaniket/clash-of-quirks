// lib/game-logic.ts

export type Stance = "in-favour" | "not-in-favour" | "pending";

export interface StanceAssignment {
  avatar1: "in-favour" | "not-in-favour";
  avatar2: "in-favour" | "not-in-favour";
}

export function assignStances(
  p1Choice: Stance,
  p2Choice: Stance
): StanceAssignment {
  // If they chose opposing sides, keep them as-is
  if (
    (p1Choice === "in-favour" && p2Choice === "not-in-favour") ||
    (p1Choice === "not-in-favour" && p2Choice === "in-favour")
  ) {
    return { avatar1: p1Choice, avatar2: p2Choice };
  }

  // If they picked the same side, force one to switch using a random flip for comedic conflict
  if (p1Choice === p2Choice && p1Choice !== "pending") {
    const coinFlip = Math.random() > 0.5;
    if (p1Choice === "in-favour") {
      return coinFlip
        ? { avatar1: "in-favour", avatar2: "not-in-favour" }
        : { avatar1: "not-in-favour", avatar2: "in-favour" };
    } else {
      return coinFlip
        ? { avatar1: "not-in-favour", avatar2: "in-favour" }
        : { avatar1: "in-favour", avatar2: "not-in-favour" };
    }
  }

  // Fallback default assignments
  return { avatar1: "in-favour", avatar2: "not-in-favour" };
}

export function validateStances(
  players: Array<{ stance: string; name: string }>
): { valid: boolean; error?: string } {
  const pending = players.filter((p) => p.stance === "pending" || !p.stance);
  if (pending.length > 0) {
    const names = pending.map((p) => p.name).join(", ");
    return { valid: false, error: `${pending.length} player(s) (${names}) haven't picked a side yet!` };
  }

  return { valid: true };
}
