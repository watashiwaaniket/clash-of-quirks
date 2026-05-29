// app/api/rooms/[id]/state/route.ts

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json({ error: "Missing room id parameter" }, { status: 400 });
    }

    const room = await prisma.room.findUnique({
      where: { id },
      include: {
        players: {
          orderBy: { createdAt: "asc" },
        },
        rounds: {
          include: {
            votes: true,
            aiScore: true,
          },
          orderBy: { roundNumber: "asc" },
        },
      },
    });

    if (!room) {
      return NextResponse.json({ error: "Room not found" }, { status: 404 });
    }

    return NextResponse.json(room);
  } catch (error) {
    console.error("Error fetching room state:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
