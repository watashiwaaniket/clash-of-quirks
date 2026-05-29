// hooks/useGameState.ts

import useSWR from "swr";

const fetcher = async (url: string) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to fetch state");
  return res.json();
};

export function useGameState(roomDbId: string | null) {
  const { data, error, mutate } = useSWR(
    roomDbId ? `/api/rooms/${roomDbId}/state` : null,
    fetcher,
    {
      refreshInterval: 1500,     // Poll every 1.5 seconds for extremely snappy multiplayer responsiveness
      dedupingInterval: 1000,
      revalidateOnFocus: true,
    }
  );

  return {
    room: data,
    error,
    isLoading: !data && !error,
    mutate,
  };
}
