import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // Create categories
  const statues = await prisma.category.upsert({
    where: { slug: "statues" },
    update: {},
    create: {
      name: "Statues",
      slug: "statues",
      description: "Handcrafted pet statues made with love and attention to detail",
    },
  });

  const keychains = await prisma.category.upsert({
    where: { slug: "keychains" },
    update: {},
    create: {
      name: "Keychains",
      slug: "keychains",
      description: "Custom pet-themed keychains to carry your furry friend everywhere",
    },
  });

  const lamps = await prisma.category.upsert({
    where: { slug: "lamps" },
    update: {},
    create: {
      name: "Lamps",
      slug: "lamps",
      description: "Unique pet-shaped lamps that bring warmth to any room",
    },
  });

  console.log("Seeded categories:", { statues, keychains, lamps });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
