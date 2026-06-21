import { db, productsTable, challengesTable, challengeDaysTable, storeLocationsTable } from "@workspace/db";

async function seed() {
  console.log("Seeding products...");
  const products = await db.insert(productsTable).values([
    {
      name: "Lola Glow Serum",
      description: "A brightening vitamin C serum formulated with natural botanicals to even skin tone, fade dark spots, and deliver a radiant glow. Lightweight and fast-absorbing.",
      price: "12500",
      imageUrl: "https://images.unsplash.com/photo-1570194065650-d99fb4bedf0a?w=400",
      skinConditions: ["hyperpigmentation", "dull skin", "uneven tone"],
      stockLevel: 50,
      inStock: true,
    },
    {
      name: "Lola Deep Moisture Cream",
      description: "Rich, deeply nourishing moisturizer with shea butter and aloe vera. Provides 24-hour hydration for dry and sensitive skin types.",
      price: "8500",
      imageUrl: "https://images.unsplash.com/photo-1556228578-8c89e6adf883?w=400",
      skinConditions: ["dryness", "sensitive skin", "flakiness"],
      stockLevel: 75,
      inStock: true,
    },
    {
      name: "Lola Acne Control Toner",
      description: "Salicylic acid toner that unclogs pores, reduces acne-causing bacteria, and controls excess oil without stripping the skin.",
      price: "6500",
      imageUrl: "https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?w=400",
      skinConditions: ["acne", "oily skin", "blackheads"],
      stockLevel: 100,
      inStock: true,
    },
    {
      name: "Lola Gentle Cleansing Oil",
      description: "Sulfate-free oil cleanser that melts away makeup, sunscreen, and impurities while leaving skin soft and balanced. Perfect first step for double cleansing.",
      price: "7000",
      imageUrl: "https://images.unsplash.com/photo-1601049541582-69d9a5fd94c6?w=400",
      skinConditions: ["all skin types", "sensitive skin"],
      stockLevel: 60,
      inStock: true,
    },
    {
      name: "Lola SPF 50 Sunscreen",
      description: "Lightweight, non-greasy mineral sunscreen with broad spectrum SPF 50. Formulated for African skin tones — no white cast.",
      price: "9500",
      imageUrl: "https://images.unsplash.com/photo-1556228720-195a672e8a03?w=400",
      skinConditions: ["all skin types", "hyperpigmentation prevention"],
      stockLevel: 80,
      inStock: true,
    },
    {
      name: "Lola Retinol Night Cream",
      description: "Anti-aging night cream with 0.3% retinol and hyaluronic acid. Reduces fine lines, improves skin texture, and promotes cell turnover while you sleep.",
      price: "15000",
      imageUrl: "https://images.unsplash.com/photo-1587467512961-120760940315?w=400",
      skinConditions: ["aging", "fine lines", "uneven texture"],
      stockLevel: 30,
      inStock: true,
    },
  ]).returning();

  console.log(`Created ${products.length} products`);

  console.log("Seeding challenges...");
  const [challenge3, challenge14, challenge30] = await db.insert(challengesTable).values([
    {
      name: "3-Day Glow Starter",
      description: "Kickstart your skincare journey with this intensive 3-day protocol. Build consistent morning and evening routines that deliver visible results fast.",
      durationDays: 3,
      targetConditions: ["dull skin", "uneven tone", "all skin types"],
    },
    {
      name: "14-Day Acne Clear Challenge",
      description: "A focused two-week program to combat acne, minimize pores, and restore skin clarity with Lola's natural formulations.",
      durationDays: 14,
      targetConditions: ["acne", "oily skin", "blackheads"],
    },
    {
      name: "30-Day Transformation",
      description: "The complete Lola experience. Thirty days of structured skincare that addresses hyperpigmentation, hydration, and anti-aging for your most radiant skin.",
      durationDays: 30,
      targetConditions: ["hyperpigmentation", "dryness", "aging", "all skin types"],
    },
  ]).returning();

  console.log(`Created 3 challenges`);

  const pIds = products.map((p) => p.id);

  if (challenge3) {
    await db.insert(challengeDaysTable).values([
      {
        challengeId: challenge3.id,
        dayNumber: 1,
        title: "Reset & Cleanse",
        morningRoutine: "Start with the Lola Gentle Cleansing Oil to remove overnight buildup. Follow with the Lola Glow Serum — apply 3-4 drops to damp skin and gently press in. Finish with SPF 50 Sunscreen.",
        eveningRoutine: "Double cleanse with the Cleansing Oil, then a foam wash. Apply 2-3 drops of Glow Serum. Lock in with the Deep Moisture Cream.",
        tips: "Tonight, avoid touching your face after your routine. Your skin needs the first 24 hours uninterrupted to reset.",
        recommendedProductIds: [pIds[0]!, pIds[3]!, pIds[4]!],
      },
      {
        challengeId: challenge3.id,
        dayNumber: 2,
        title: "Hydrate & Protect",
        morningRoutine: "Cleanse, apply the Glow Serum, then layer on the Deep Moisture Cream. Wait 5 minutes before SPF.",
        eveningRoutine: "Cleanse thoroughly. Apply Glow Serum, concentrating on any dark spot areas. Follow with Deep Moisture Cream.",
        tips: "Drink at least 8 glasses of water today. Skincare works from the inside out.",
        recommendedProductIds: [pIds[0]!, pIds[1]!, pIds[4]!],
      },
      {
        challengeId: challenge3.id,
        dayNumber: 3,
        title: "Reveal Your Glow",
        morningRoutine: "Your full routine: Cleanse, Serum, Moisture Cream, SPF. Take a photo in natural light — this is your Day 3 progress photo.",
        eveningRoutine: "Treat yourself to a gentle 60-second facial massage while applying your Deep Moisture Cream.",
        tips: "Consistency is your superpower. You've completed 3 days — keep this routine going daily.",
        recommendedProductIds: [pIds[0]!, pIds[1]!, pIds[3]!, pIds[4]!],
      },
    ]);
  }

  if (challenge14) {
    const days14 = [];
    for (let i = 1; i <= 14; i++) {
      days14.push({
        challengeId: challenge14.id,
        dayNumber: i,
        title: i <= 3 ? "Foundation: Cleanse & Balance" : i <= 7 ? "Active Treatment" : i <= 10 ? "Soothe & Strengthen" : "Maintain & Refine",
        morningRoutine: `Day ${i}: Cleanse, apply Acne Control Toner, ${i > 5 ? "light moisturizer" : "let toner air dry"}. Always finish with SPF 50.`,
        eveningRoutine: `Day ${i}: Double cleanse. Apply Acne Control Toner. ${i > 7 ? "Follow with Retinol Night Cream on textured areas." : "Finish with lightweight moisturizer."}`,
        tips: i % 3 === 0 ? "Resist the urge to pop or pick. Broken skin increases scarring risk." : i % 3 === 1 ? "Change your pillowcase tonight. Bacteria buildup is a major acne trigger." : "If you notice purging (temporary breakout), this is normal. Stay consistent.",
        recommendedProductIds: [pIds[2]!, pIds[3]!, i > 7 ? pIds[5]! : pIds[1]!],
      });
    }
    await db.insert(challengeDaysTable).values(days14);
  }

  if (challenge30) {
    const days30 = [];
    for (let i = 1; i <= 30; i++) {
      const week = Math.ceil(i / 7);
      days30.push({
        challengeId: challenge30.id,
        dayNumber: i,
        title: week === 1 ? "Week 1: Foundation" : week === 2 ? "Week 2: Targeted Treatment" : week === 3 ? "Week 3: Intensive Care" : "Week 4: Transformation",
        morningRoutine: `Day ${i}: Cleanse with Cleansing Oil. Apply Glow Serum to damp skin. ${week >= 2 ? "Layer Deep Moisture Cream." : "Apply light moisturizer."} Finish with SPF 50.`,
        eveningRoutine: `Day ${i}: Double cleanse. ${i > 14 ? "Apply Retinol Night Cream to target aging and texture." : "Apply Glow Serum for brightening."} ${week >= 3 ? "Seal with Deep Moisture Cream." : ""}`,
        tips: week === 1 ? "Build the habit: same time every morning and evening." : week === 2 ? "Take your 2-week progress photo. Compare to Day 1 in the same lighting." : week === 3 ? "Your skin is now adapted. You may increase Retinol frequency if no irritation." : "You've completed the 30-day challenge. Maintain this routine permanently.",
        recommendedProductIds: [pIds[0]!, pIds[1]!, pIds[4]!, week >= 3 ? pIds[5]! : pIds[2]!],
      });
    }
    await db.insert(challengeDaysTable).values(days30);
  }

  console.log("Seeding store locations...");
  await db.insert(storeLocationsTable).values([
    {
      name: "Lola Skincare — Victoria Island",
      address: "15 Adeola Odeku Street",
      city: "Lagos",
      state: "Lagos",
      phone: "08012345678",
      latitude: "6.4281",
      longitude: "3.4219",
      openingHours: "Mon–Sat: 9am – 7pm, Sun: 11am – 5pm",
    },
    {
      name: "Lola Skincare — Ikeja",
      address: "23 Allen Avenue, Ikeja",
      city: "Ikeja",
      state: "Lagos",
      phone: "08023456789",
      latitude: "6.6018",
      longitude: "3.3515",
      openingHours: "Mon–Sat: 9am – 8pm",
    },
    {
      name: "Lola Skincare — Abuja",
      address: "Plot 45 Wuse 2",
      city: "Abuja",
      state: "FCT",
      phone: "09034567890",
      latitude: "9.0765",
      longitude: "7.3986",
      openingHours: "Mon–Fri: 10am – 7pm, Sat: 10am – 6pm",
    },
    {
      name: "Lola Skincare — Port Harcourt",
      address: "12 Rumuola Road, Rumuola",
      city: "Port Harcourt",
      state: "Rivers",
      phone: "08045678901",
      latitude: "4.8242",
      longitude: "7.0336",
      openingHours: "Mon–Sat: 9am – 7pm",
    },
  ]);

  console.log("Seed complete!");
}

seed().catch(console.error).finally(() => process.exit(0));
