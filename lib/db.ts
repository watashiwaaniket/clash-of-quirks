// lib/db.ts

import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createPrismaClient(): PrismaClient {
  const rawConnectionString = process.env.DATABASE_URL;
  const connectionString = rawConnectionString?.replace(/^"|"$/g, "").trim();
  console.log("DEBUG: DATABASE_URL inside createPrismaClient:", connectionString ? "FOUND (has length " + connectionString.length + ")" : "NOT FOUND / UNDEFINED");
  if (!connectionString) {
    throw new Error(
      "process.env.DATABASE_URL is not defined! Please make sure your database connection string is set up in your .env file."
    );
  }

  // Use the standard pg adapter for Node.js environments (Next.js server actions)
  const pool = new Pool({ connectionString });
  const adapter = new PrismaPg(pool);
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
