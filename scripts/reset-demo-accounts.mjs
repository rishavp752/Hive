// Run ONCE against the live database: the old seed passwords and recovery key are public on GitHub.
// Usage: set DATABASE_URL, then `node scripts/reset-demo-accounts.mjs`
import { PrismaClient } from "@prisma/client";
import crypto from "crypto";

const prisma = new PrismaClient();
const USERNAMES = ["campus_admin", "aarav_iit", "diya_ju", "kabir_nit", "meera_vit", "vivaan_dtu", "zoya_bits", "rohan_aec", "naina_mit", "aryan_srm", "tara_xav"];
const random = () => crypto.randomBytes(12).toString("base64url");

const hashPassword = (password) =>
  new Promise((resolve, reject) => {
    const salt = crypto.randomBytes(16).toString("hex");
    crypto.scrypt(password, salt, 64, (err, key) =>
      err ? reject(err) : resolve(`${salt}:${key.toString("hex")}`)
    );
  });

async function main() {
  for (const username of USERNAMES) {
    const user = await prisma.user.findUnique({ where: { username } });
    if (!user) continue;
    const password = random();
    const recoveryKey = `LOOP-${random()}`.toUpperCase();
    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: await hashPassword(password),
        recoveryKeyHash: crypto.createHash("sha256").update(recoveryKey).digest("hex"),
      },
    });
    await prisma.session.deleteMany({ where: { userId: user.id } });
    console.log(`@${username} reset`);
    if (user.role === "ADMIN") {
      console.log(`  NEW admin password:     ${password}`);
      console.log(`  NEW admin recovery key: ${recoveryKey}`);
      console.log("  Save these now. They are not shown again.");
    }
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
