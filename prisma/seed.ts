import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "@prisma/client";
import "dotenv/config";

const url = new URL(process.env.DATABASE_URL!);
const adapter = new PrismaMariaDb({
  host: url.hostname,
  port: Number(url.port) || 3306,
  user: url.username,
  password: url.password,
  database: url.pathname.slice(1),
});
const prisma = new PrismaClient({ adapter });

async function main() {
  // Create categories
  const statues = await prisma.category.upsert({
    where: { slug: "statues" },
    update: {},
    create: {
      name: "Statues",
      slug: "statues",
      description:
        "Handcrafted pet statues made with love and attention to detail",
    },
  });

  const keychains = await prisma.category.upsert({
    where: { slug: "keychains" },
    update: {},
    create: {
      name: "Keychains",
      slug: "keychains",
      description:
        "Custom pet-themed keychains to carry your furry friend everywhere",
    },
  });

  const lamps = await prisma.category.upsert({
    where: { slug: "lamps" },
    update: {},
    create: {
      name: "Lamps",
      slug: "lamps",
      description:
        "Unique pet-shaped lamps that bring warmth to any room",
    },
  });

  console.log("Seeded categories:", {
    statues: statues.name,
    keychains: keychains.name,
    lamps: lamps.name,
  });

  // Create sample products
  const products = [
    {
      name: "Golden Retriever Statue",
      slug: "golden-retriever-statue",
      description:
        "A beautifully detailed handcrafted statue of a Golden Retriever. Each piece is sculpted with care to capture the gentle, loyal spirit of the breed. Makes a perfect gift for dog lovers.",
      price: 8999,
      categoryId: statues.id,
      featured: true,
    },
    {
      name: "Persian Cat Statue",
      slug: "persian-cat-statue",
      description:
        "An elegant statue capturing the regal beauty of a Persian cat. Hand-painted with realistic details from whisker to tail tip.",
      price: 7999,
      categoryId: statues.id,
      featured: true,
    },
    {
      name: "French Bulldog Statue",
      slug: "french-bulldog-statue",
      description:
        "A charming miniature statue of a French Bulldog with all the adorable wrinkles and bat ears you love. Handcrafted from premium materials.",
      price: 6999,
      categoryId: statues.id,
      featured: false,
    },
    {
      name: "Corgi Keychain",
      slug: "corgi-keychain",
      description:
        "An adorable Corgi keychain with a fluffy butt that will make you smile every time you grab your keys. Durable and lightweight.",
      price: 1999,
      categoryId: keychains.id,
      featured: true,
    },
    {
      name: "Tabby Cat Keychain",
      slug: "tabby-cat-keychain",
      description:
        "A playful tabby cat keychain in a classic curled-up sleeping pose. Made from durable resin with hand-painted details.",
      price: 1799,
      categoryId: keychains.id,
      featured: false,
    },
    {
      name: "Paw Print Keychain",
      slug: "paw-print-keychain",
      description:
        "A minimalist paw print keychain that celebrates your love for your pet. Available in a warm matte finish.",
      price: 1499,
      categoryId: keychains.id,
      featured: false,
    },
    {
      name: "Sleeping Cat Lamp",
      slug: "sleeping-cat-lamp",
      description:
        "A warm-glowing lamp shaped like a peacefully sleeping cat. Provides soft ambient light perfect for a nightstand or reading nook.",
      price: 12999,
      categoryId: lamps.id,
      featured: true,
    },
    {
      name: "Howling Wolf Lamp",
      slug: "howling-wolf-lamp",
      description:
        "A striking silhouette lamp of a howling wolf with warm LED backlighting. Creates a dramatic shadow effect on your wall.",
      price: 14999,
      categoryId: lamps.id,
      featured: false,
    },
    {
      name: "Dachshund Desk Lamp",
      slug: "dachshund-desk-lamp",
      description:
        "A playful dachshund-shaped desk lamp with an adjustable warm glow. The long body provides a surprisingly practical light spread.",
      price: 11999,
      categoryId: lamps.id,
      featured: true,
    },
  ];

  for (const product of products) {
    await prisma.product.upsert({
      where: { slug: product.slug },
      update: {},
      create: product,
    });
  }

  console.log(`Seeded ${products.length} products`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
