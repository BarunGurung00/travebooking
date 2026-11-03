import { PrismaClient } from "@prisma/client";
import { seedGeos } from "./seeds/geo/nepal";
import { seedPois } from "./seeds/poi/core";
import { seedCategories } from "./seeds/permit/categories";
import { seedVisaTims } from "./seeds/permit/visa-tims";
import { seedNationalParks } from "./seeds/permit/national-parks";
import { seedRestrictedAreas } from "./seeds/permit/restricted-areas";
import { seedLocalMunicipality } from "./seeds/permit/local-municipality";
import { seedClimbing } from "./seeds/permit/climbing";
import { seedSpecialClearances } from "./seeds/permit/special-clearances";
import { seedTreks } from "./seeds/poi/treks";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding database...\n");

  await seedGeos(prisma);              // 1. Geos first — everything else depends
  await seedPois(prisma);              // 2. Base POIs (hotels, restaurants, etc.)
  await seedTreks(prisma);             // 3. Treks (Poi + TrekDetail)

  await seedCategories(prisma);        // 4. Permit tree — independent of POIs
  await seedVisaTims(prisma);
  await seedNationalParks(prisma);
  await seedRestrictedAreas(prisma);
  await seedLocalMunicipality(prisma);
  await seedClimbing(prisma);
  await seedSpecialClearances(prisma);

  console.log("\n🎉 All seeds complete!");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());