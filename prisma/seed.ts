import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const SHOP_SLUG = "northside-barbers";

async function main() {
  await prisma.shop.deleteMany({
    where: { slug: { in: ["demo", SHOP_SLUG] } },
  });

  const passwordHash = await bcrypt.hash("Welcome2025!", 10);

  const owner = await prisma.user.upsert({
    where: { email: "team@northsidebarbers.co" },
    update: { passwordHash, name: "Morgan Ellis" },
    create: {
      email: "team@northsidebarbers.co",
      passwordHash,
      name: "Morgan Ellis",
    },
  });

  const shop = await prisma.shop.upsert({
    where: { slug: SHOP_SLUG },
    update: {
      name: "Northside Barbers",
      tagline: "Walk-ins welcome. Book online to skip the wait.",
      merchantType: "BARBER",
    },
    create: {
      ownerId: owner.id,
      name: "Northside Barbers",
      slug: SHOP_SLUG,
      tagline: "Walk-ins welcome. Book online to skip the wait.",
      merchantType: "BARBER",
    },
  });

  const stylists = ["Alex", "Jordan", "Sam"];
  for (const name of stylists) {
    const id = `stylist-${name.toLowerCase()}`;
    await prisma.stylist.upsert({
      where: { id },
      update: { name, active: true, shopId: shop.id },
      create: { id, shopId: shop.id, name, active: true },
    });
  }

  const services = [
    { id: "svc-cut", name: "Haircut", durationMinutes: 30, priceCents: 3500 },
    { id: "svc-beard", name: "Beard trim", durationMinutes: 20, priceCents: 2000 },
    { id: "svc-cut-beard", name: "Cut + beard", durationMinutes: 45, priceCents: 5000 },
    { id: "svc-lineup", name: "Lineup", durationMinutes: 15, priceCents: 1500 },
  ];

  for (const s of services) {
    await prisma.service.upsert({
      where: { id: s.id },
      update: {
        name: s.name,
        durationMinutes: s.durationMinutes,
        priceCents: s.priceCents,
        shopId: shop.id,
      },
      create: {
        id: s.id,
        shopId: shop.id,
        name: s.name,
        durationMinutes: s.durationMinutes,
        priceCents: s.priceCents,
      },
    });
  }

  const alex = await prisma.stylist.findFirst({
    where: { shopId: shop.id, name: "Alex" },
  });
  const haircut = await prisma.service.findFirst({
    where: { shopId: shop.id, name: "Haircut" },
  });

  await prisma.shopDomain.upsert({
    where: { hostname: "northside.localhost" },
    update: { shopId: shop.id },
    create: { shopId: shop.id, hostname: "northside.localhost" },
  });

  if (alex && haircut) {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(10, 0, 0, 0);

    await prisma.appointment.upsert({
      where: { id: "appt-opening-block" },
      update: {},
      create: {
        id: "appt-opening-block",
        shopId: shop.id,
        manageToken: randomBytes(16).toString("hex"),
        clientName: "Marcus Lee",
        phone: "(555) 214-8801",
        notes: "Regular taper, medium fade.",
        startAt: tomorrow,
        stylistId: alex.id,
        serviceId: haircut.id,
      },
    });
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
