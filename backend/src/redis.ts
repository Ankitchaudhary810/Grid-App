import Redis from "ioredis";
import dotenv from "dotenv";

dotenv.config();
const redisUrl = process.env.REDIS_URL;
export const redis = new Redis(redisUrl!);

redis.on("error", (err) => console.error("Redis connection error:", err));
redis.on("connect", () => console.log("Redis connected"));

export async function claimBlock(
  blockId: number,
  userId: string,
  color: string,
  ownerName: string,
) {
  const result = await redis.set(`block:${blockId}`, userId, "NX");

  if (result === "OK") {
    await redis.hset(`block:${blockId}:meta`, {
      color,
      ownerName,
    });
    return true;
  }

  return false;
}
