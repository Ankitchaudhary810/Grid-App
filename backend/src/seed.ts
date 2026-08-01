import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({
  adapter,
});

async function main() {
  const TOTAL_BLOCKS = 1000;

  const data = Array.from({ length: TOTAL_BLOCKS }, (_, i) => ({
    id: i,
  }));

  await prisma.block.createMany({
    data,
    skipDuplicates: true,
  });

  console.log(`Seeded ${TOTAL_BLOCKS} blocks`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
