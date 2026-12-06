import mongoose from 'mongoose';
import { transformJSON } from './Author.js';

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email'],
    },
    passwordHash: {
      type: String,
      required: [true, 'Passwordhash is required'],
      select: false,
    },
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
  },
},
  {
    timestamps: true,
    strict: true,
    toJSON: { transform: transformJSON },
  }
);

export default mongoose.model('User', userSchema);