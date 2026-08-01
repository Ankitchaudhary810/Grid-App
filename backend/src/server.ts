import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import cors from "cors";
import dotenv from "dotenv";
import { claimBlock, redis } from "./redis";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const httpServer = createServer(app);
const io = new Server(httpServer, { cors: { origin: "*" } });
const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({
  adapter,
});

function broadcastPresence() {
  io.emit("presence:update", { count: io.engine.clientsCount });
}
io.on("connection", (socket) => {
  console.log("User connected:", socket.id);
  broadcastPresence();

  socket.on("claim-block", async ({ blockId, userId, color, username }) => {
    try {
      const won = await claimBlock(
        blockId,
        userId,
        color,
        username || "unknown",
      );

      if (won) {
        io.emit("block:update", {
          blockId,
          ownerId: userId,
          color,
          ownerName: username,
        });

        await prisma.block.upsert({
          where: { id: blockId },
          update: {
            ownerId: userId,
            ownerName: username,
            color,
            capturedAt: new Date(),
          },
          create: {
            id: blockId,
            ownerId: userId,
            ownerName: username,
            color,
            capturedAt: new Date(),
          },
        });
      } else {
        socket.emit("claim-rejected", { blockId });
      }
    } catch (err) {
      console.error("claim-block failed for blockId", blockId, err);
      socket.emit("claim-rejected", { blockId });
    }
  });

  socket.on("disconnect", () => {
    broadcastPresence();
    console.log("User disconnected:", socket.id);
  });
});

app.get("/api/blocks", async (_req, res) => {
  const blocks = await prisma.block.findMany({ orderBy: { id: "asc" } });
  res.json(blocks);
});

app.get("/api/config", async (_req, res) => {
  const totalBlocks = await prisma.block.count();
  res.json({ totalBlocks, cols: 20 });
});

async function rehydrateRedis() {
  const claimed = await prisma.block.findMany({
    where: { ownerId: { not: null } },
  });
  for (const b of claimed) {
    await redis.set(`block:${b.id}`, b.ownerId!);
    await redis.hset(`block:${b.id}:meta`, {
      color: b.color ?? "",
      ownerName: b.ownerName ?? "",
    });
  }
  console.log(`rehydrate ${claimed.length} claimed blocks into Redis`);
}

const PORT = process.env.PORT || 4000;
httpServer.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  rehydrateRedis();
});
