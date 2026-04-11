/**
 * ROSCA Protocol — Admin Seed CLI Script
 *
 * Interactive CLI to create the first super_admin user.
 * Only works when zero admin users exist in the database.
 *
 * Usage:
 *   cd api
 *   npm run seed:admin
 */
import "dotenv/config";
import * as readline from "readline";
import * as argon2 from "argon2";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function ask(question: string): Promise<string> {
  return new Promise((resolve) => {
    rl.question(question, (answer) => resolve(answer.trim()));
  });
}

function askPassword(question: string): Promise<string> {
  return new Promise((resolve) => {
    // Note: In a real terminal, we'd hide input. readline doesn't support
    // hidden input natively, but this works for the seed script.
    rl.question(question, (answer) => resolve(answer.trim()));
  });
}

async function main() {
  console.log("");
  console.log("╔══════════════════════════════════════════════════╗");
  console.log("║     ROSCA Protocol — Super Admin Setup           ║");
  console.log("╚══════════════════════════════════════════════════╝");
  console.log("");

  // Check if any admins exist
  const existingCount = await prisma.adminUser.count();
  if (existingCount > 0) {
    console.log(`⚠️  There are already ${existingCount} admin user(s) in the database.`);
    const proceed = await ask("Do you want to create another super_admin? (yes/no): ");
    if (proceed.toLowerCase() !== "yes") {
      console.log("Aborted.");
      process.exit(0);
    }
  } else {
    console.log("No admin users found. Let's create the first super_admin.\n");
  }

  // Collect details
  const name = await ask("👤 Full name: ");
  if (!name || name.length < 2) {
    console.error("❌ Name must be at least 2 characters.");
    process.exit(1);
  }

  const email = await ask("📧 Email: ");
  if (!email || !email.includes("@")) {
    console.error("❌ Please enter a valid email address.");
    process.exit(1);
  }

  // Check email uniqueness
  const existingEmail = await prisma.adminUser.findUnique({ where: { email } });
  if (existingEmail) {
    console.error(`❌ An admin with email "${email}" already exists.`);
    process.exit(1);
  }

  const password = await askPassword("🔑 Password (min 8 chars): ");
  if (!password || password.length < 8) {
    console.error("❌ Password must be at least 8 characters.");
    process.exit(1);
  }

  const confirmPassword = await askPassword("🔑 Confirm password: ");
  if (password !== confirmPassword) {
    console.error("❌ Passwords do not match.");
    process.exit(1);
  }

  // Confirm
  console.log("");
  console.log("┌─────────────────────────────────────────────────┐");
  console.log(`│  Name:   ${name.padEnd(39)}│`);
  console.log(`│  Email:  ${email.padEnd(39)}│`);
  console.log(`│  Role:   ${"super_admin".padEnd(39)}│`);
  console.log("└─────────────────────────────────────────────────┘");
  console.log("");

  const confirm = await ask("Create this super_admin user? (yes/no): ");
  if (confirm.toLowerCase() !== "yes") {
    console.log("Aborted.");
    process.exit(0);
  }

  // Hash password and create
  console.log("\n⏳ Hashing password with Argon2...");
  const passwordHash = await argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 65536,    // 64 MB
    timeCost: 3,
    parallelism: 4,
  });

  const admin = await prisma.adminUser.create({
    data: {
      email,
      passwordHash,
      name,
      role: "super_admin",
    },
  });

  console.log("");
  console.log("✅ Super admin created successfully!");
  console.log(`   ID:    ${admin.id}`);
  console.log(`   Email: ${admin.email}`);
  console.log(`   Role:  ${admin.role}`);
  console.log("");
  console.log("You can now login at POST /api/v1/auth/admin/login");
  console.log("");

  rl.close();
  await prisma.$disconnect();
}

main().catch(async (err) => {
  console.error("Fatal error:", err);
  await prisma.$disconnect();
  process.exit(1);
});
