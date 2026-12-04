// scripts/scrape-lpu.ts
// Scrapes Lovely Professional University announcements and events, then upserts into Prisma DB.

import Parser from "rss-parser";
import * as cheerio from "cheerio";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const parser = new Parser();

const FEEDS = [
  "https://happenings.lpu.in/category/events-and-visitors/feed/",
  "https://happenings.lpu.in/feed/",
];

async function fetchRssItems(feedUrl) {
  const feed = await parser.parseURL(feedUrl);
  const items = [];

  for (const entry of feed.items || []) {
    const title = (entry.title || "").trim();
    const link = (entry.link || "").trim();
    if (!title || !link) continue;

    const rawHtml = (entry["content:encoded"]) || entry.content || entry.contentSnippet || "";
    const $ = cheerio.load(rawHtml);
    const description = (entry.contentSnippet || $.text() || "").replace(/\s+/g, " ").trim().slice(0, 500);
    const imageUrl = $("img").first().attr("src") || null;
    const postedAt = entry.isoDate ? new Date(entry.isoDate) : entry.pubDate ? new Date(entry.pubDate) : new Date();

    items.push({ title, link, postedAt, description, imageUrl });
  }
  return items;
}

async function upsertNews(items) {
  let count = 0;
  for (const item of items) {
    try {
      await prisma.newsItem.upsert({
        where: { link: item.link },
        update: {
          title: item.title,
          description: item.description,
          imageUrl: item.imageUrl,
          postedAt: item.postedAt,
        },
        create: {
          title: item.title,
          description: item.description,
          imageUrl: item.imageUrl,
          link: item.link,
          postedAt: item.postedAt,
        },
      });
      count++;
    } catch (e) {
      console.error("Failed upsert for", item.link, e);
    }
  }
  return count;
}

async function main() {
  const allItems = [];
  for (const url of FEEDS) {
    try {
      const items = await fetchRssItems(url);
      allItems.push(...items);
    } catch (e) {
      console.error("Error fetching", url, e);
    }
  }
  const saved = await upsertNews(allItems);
  console.log(`✅ Scraped and upserted ${saved} LPU news/event items`);
  await prisma.$disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
