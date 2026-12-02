// Legacy root seed. The authoritative seed is backend/prisma/seed.ts.
const { PrismaClient } = require("@prisma/client"); const bcrypt = require("bcryptjs");
const prisma = new PrismaClient(); const J = JSON.stringify;
async function main() {
  const plans = [
    { code: "FREE", name: "Free Explorer", price: 0, features: ["5 recommendations/day", "Basic guidance", "20 favorites"], quotas: { dailyRecommendations: 5, maxFavorites: 20, maxCollections: 1 } },
    { code: "PREMIUM", name: "Premium Creator", price: 199, features: ["Unlimited recommendations", "Advanced camera tips", "Couple & group poses"], quotas: { dailyRecommendations: 9999, maxFavorites: 100000, maxCollections: 100000 } },
    { code: "PRO", name: "Professional", price: 499, features: ["Everything in Premium", "Client projects", "Event assistance"], quotas: { dailyRecommendations: 9999, maxFavorites: 100000, maxCollections: 100000 } }];
  for (const p of plans) await prisma.subscriptionPlan.upsert({ where: { code: p.code }, update: {}, create: { ...p, features: J(p.features), quotas: J(p.quotas) } });
  await prisma.user.upsert({ where: { email: "admin@posely.ai" }, update: {}, create: { email: "admin@posely.ai", fullName: "Admin", role: "ADMIN", passwordHash: await bcrypt.hash("Admin12345!", 12) } });
  await prisma.pose.deleteMany();
  const poses = [
    ["Over-the-Shoulder Glance", "Elegant look back over your shoulder.", "Turn body 45 degrees away, shoulders relaxed.", "One hand lightly on hip.", "Soft, subtle smile.", "Eye level, slightly from behind.", "Rotate chin toward the camera.", "EASY", 1, 1, ["casual", "graduation"], ["dress", "casual"], ["outdoor", "street"], ["elegant", "confident"], ["lifestyle"], false],
    ["Habesha Kemis Twirl", "Showcase the embroidery with a gentle spin.", "Feet apart, turn mid-motion.", "Hold skirt edge lightly.", "Joyful, natural laugh.", "Low angle, full length.", "Use burst mode to catch the flow.", "MEDIUM", 1, 1, ["timkat", "wedding", "meskel"], ["traditional"], ["outdoor", "cultural site"], ["playful", "elegant"], ["editorial"], false],
    ["Forehead Touch", "Intimate couple pose.", "Stand close, lean heads together.", "Hands on partner's arms.", "Eyes closed, calm smile.", "Eye level, side profile.", "Keep shoulders relaxed.", "EASY", 2, 2, ["wedding", "casual"], ["suit", "dress"], ["outdoor", "studio"], ["romantic"], ["classic"], false],
    ["Power Stance", "Strong confident full-body pose.", "Feet shoulder-width, chest open.", "Hands in pockets or arms crossed.", "Serious, direct gaze.", "Slightly low angle.", "Great for professional branding.", "EASY", 1, 1, ["business", "graduation"], ["suit"], ["studio", "indoor"], ["confident", "serious"], ["classic", "editorial"], false],
    ["Group Staggered Line", "Friends at different heights.", "Stagger depth and height across the group.", "Arms around shoulders.", "Big natural smiles.", "Eye level, wide lens.", "Vary heights so every face is visible.", "EASY", 3, 10, ["birthday", "casual"], ["casual"], ["outdoor", "street"], ["playful", "candid"], ["lifestyle"], false],
    ["Walking Candid", "Natural walking shot.", "Mid-stride, look ahead.", "Swing arms naturally.", "Relaxed, candid.", "Slightly low, tracking.", "Take multiple burst shots.", "MEDIUM", 1, 1, ["casual", "fashion"], ["casual", "sportswear"], ["street", "outdoor"], ["candid", "confident"], ["documentary", "lifestyle"], true]];
  for (const p of poses) await prisma.pose.create({ data: { name: p[0], description: p[1], bodyPositioning: p[2], handPlacement: p[3], facialExpression: p[4], cameraAngle: p[5], tips: p[6], difficulty: p[7], minPeople: p[8], maxPeople: p[9], occasions: J(p[10]), outfitTypes: J(p[11]), locations: J(p[12]), moods: J(p[13]), styles: J(p[14]), isPremium: p[15] } });
  console.log("Seeded plans, admin (admin@posely.ai / Admin12345!), poses.");
}
main().finally(() => prisma.$disconnect());
