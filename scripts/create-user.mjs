// Creates (or updates the password of) the dashboard user.
// Usage: node scripts/create-user.mjs <email> <password>
//
// There is no public signup page by design — this is a single/few-user
// personal dashboard, not a multi-tenant app, so account creation is a
// deliberate CLI action rather than an open HTTP endpoint.
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const [, , email, password] = process.argv;

if (!email || !password) {
  console.error("Usage: node scripts/create-user.mjs <email> <password>");
  process.exit(1);
}
if (password.length < 8) {
  console.error("Password must be at least 8 characters.");
  process.exit(1);
}

const prisma = new PrismaClient();

const hashedPassword = await bcrypt.hash(password, 12);

const user = await prisma.user.upsert({
  where: { email },
  create: { email, hashedPassword },
  update: { hashedPassword },
});

console.log(`User ready: ${user.email} (${user.id})`);
await prisma.$disconnect();
