import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Syncing CampusCraft canonical skill taxonomy...');

  const skillsData = [
    // Web Development
    { name: 'HTML', category: 'Web Development' },
    { name: 'CSS', category: 'Web Development' },
    { name: 'JavaScript', category: 'Web Development' },
    { name: 'React', category: 'Web Development' },
    { name: 'Next.js', category: 'Web Development' },
    { name: 'Tailwind CSS', category: 'Web Development' },
    { name: 'Node.js', category: 'Web Development' },
    { name: 'TypeScript', category: 'Web Development' },
    // App Development
    { name: 'Flutter', category: 'App Development' },
    { name: 'React Native', category: 'App Development' },
    { name: 'Swift', category: 'App Development' },
    { name: 'Kotlin', category: 'App Development' },
    // UI/UX Design
    { name: 'Figma', category: 'UI/UX Design' },
    { name: 'Wireframing', category: 'UI/UX Design' },
    { name: 'Prototyping', category: 'UI/UX Design' },
    { name: 'User Research', category: 'UI/UX Design' },
    // Graphic Design
    { name: 'Adobe Photoshop', category: 'Graphic Design' },
    { name: 'Adobe Illustrator', category: 'Graphic Design' },
    { name: 'Canva Pro', category: 'Graphic Design' },
    { name: 'Logo Design', category: 'Graphic Design' },
    // Data Science & AI/ML
    { name: 'Python', category: 'Programming' },
    { name: 'Data Analysis', category: 'Data Science' },
    { name: 'Machine Learning', category: 'AI/ML' },
    { name: 'Pandas', category: 'Data Science' },
    // Content Writing & Marketing
    { name: 'Copywriting', category: 'Content Writing' },
    { name: 'SEO Optimization', category: 'Digital Marketing' },
    { name: 'Social Media Management', category: 'Digital Marketing' },
    // Video Editing & Photography
    { name: 'Premiere Pro', category: 'Video Editing' },
    { name: 'After Effects', category: 'Video Editing' },
    { name: 'Event Photography', category: 'Photography' },
    // Business & Research
    { name: 'Market Research', category: 'Business and Research' },
    { name: 'Pitch Deck Creation', category: 'Business and Research' },
  ];

  for (const s of skillsData) {
    await prisma.skill.upsert({
      where: { name: s.name },
      update: { category: s.category },
      create: s,
    });
  }

  console.log(`Synced ${skillsData.length} skills without inserting dummy users or gigs.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
