import mongoose from 'mongoose';
import { connectDatabase } from '../config/db.js';
import { User } from '../models/index.js';
import { hashPassword, validatePasswordStrength } from '../utils/password.js';

async function seedAdmin() {
  const adminName = (process.env.ADMIN_NAME || 'Super Admin').trim();
  const adminUsername = (process.env.ADMIN_USERNAME || 'admin')
    .trim()
    .toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || '';

  const strengthError = validatePasswordStrength(adminPassword);
  if (strengthError) {
    console.error(
      `ADMIN_PASSWORD must be provided via environment (${strengthError})`
    );
    process.exit(1);
  }

  await connectDatabase();

  const passwordHash = await hashPassword(adminPassword);
  const existing = await User.findOne({ username: adminUsername });

  if (existing) {
    existing.name = adminName;
    existing.role = 'super_admin';
    existing.active = true;
    existing.passwordHash = passwordHash;
    existing.tokenVersion += 1; 
    await existing.save();
    console.log(`Updated existing Super Admin account "${adminUsername}".`);
  } else {
    await User.create({
      name: adminName,
      username: adminUsername,
      passwordHash,
      role: 'super_admin',
      active: true,
    });
    console.log(`Created Super Admin account "${adminUsername}".`);
  }

  await mongoose.disconnect();
}

seedAdmin().catch(async (error) => {
  console.error('Admin seed failed:', error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
