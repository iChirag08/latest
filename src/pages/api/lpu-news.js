import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export default async function handler(req, res) {
  try {
    const news = await prisma.newsItem.findMany({
      orderBy: { postedAt: "desc" },
    });
    res.status(200).json(news);
  } catch (error) {
    console.error("Failed to fetch LPU news", error);
    res.status(500).json({ error: "Failed to fetch news" });
  } finally {
    await prisma.$disconnect();
  }
}
