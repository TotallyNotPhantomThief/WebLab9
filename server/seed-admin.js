import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import User from './models/User.js';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/readinglist';
const email = process.env.ADMIN_EMAIL;
const password = process.env.ADMIN_PASSWORD;

async function run() {
  if (!email || !password) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must be set in server/.env');
  }
  if (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
    throw new Error('ADMIN_PASSWORD must have at least 8 characters and at most 72 bytes');
  }

  await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 3000 });
  await User.init();

  const passwordHash = await bcrypt.hash(password, 12);
  const adminEmail = email.trim().toLowerCase();

 
  const admin = await User.findOneAndUpdate(
    { email: adminEmail },
    { email: adminEmail, passwordHash, role: 'admin' },
    { upsert: true, returnDocument: 'after', runValidators: true, setDefaultsOnInsert: true }
  );

  console.log(`Administrator ready: ${admin.email}`);
}

try {
  await run();
} catch (err) {
  console.error('seed-admin failed:', err.message);
  process.exitCode = 1; 
} finally {
  await mongoose.disconnect();
}