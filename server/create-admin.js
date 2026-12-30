import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: {
    type: String,
    unique: true,
    required: true,
    lowercase: true,
    trim: true
  },
  passwordHash: { type: String, required: true },
  role: {
    type: String,
    enum: ['reader', 'writer', 'admin'],
    default: 'writer'
  }
}, { timestamps: true });

const User = mongoose.model('User', UserSchema);

async function createAdmin() {
  try {
    if (!process.env.MONGODB_URI ||
        !process.env.ADMIN_EMAIL ||
        !process.env.ADMIN_PASSWORD ||
        !process.env.ADMIN_NAME) {
      throw new Error('Required environment variables are missing');
    }

    if (process.env.ADMIN_PASSWORD.length < 12) {
      throw new Error('Admin password must be at least 12 characters');
    }

    await mongoose.connect(process.env.MONGODB_URI);

    const existingAdmin = await User.findOne({ role: 'admin' });

    if (existingAdmin) {
      throw new Error('An admin account already exists');
    }

    const email = process.env.ADMIN_EMAIL.trim().toLowerCase();

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      throw new Error('This email already has an account');
    }

    await User.create({
      name: process.env.ADMIN_NAME.trim(),
      email,
      passwordHash: await bcrypt.hash(
        process.env.ADMIN_PASSWORD,
        12
      ),
      role: 'admin'
    });

    console.log('SLHUB admin account created successfully.');
  } catch (error) {
    console.error('Admin setup failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

createAdmin();
