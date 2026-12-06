import mongoose from 'mongoose';
import { transformJSON } from './Author.js';

export const GENRES = ['fiction', 'non-fiction', 'science', 'history', 'fantasy', 'other'];

const currentYear = () => new Date().getFullYear();

const bookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'title is required'],
      trim: true,
      minLength: [1, 'title must be 1 to 100 characters'],
      maxLength: [100, 'title must be 1 to 100 characters'],
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Author',
      required: [true, 'author is required'],
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'owner is required'],
    },
    year: {
      type: Number,
      required: [true, 'year is required'],
      min: [1000, 'year must be an integer between 1000 and the current year'],
      validate: {
        validator: (value) => Number.isInteger(value) && value <= currentYear(),
        message: 'year must be an integer between 1000 and the current year',
      },
    },
    genre: {
      type: String,
      enum: {
        values: GENRES,
        message: `genre must be one of: ${GENRES.join(', ')}`,
      },
      default: 'other',
    },
    read: {
      type: Boolean,
      default: false,
    },
    rating: {
      type: Number,
      default: null,
      min: [1, 'rating must be an integer from 1 to 5, or null'],
      max: [5, 'rating must be an integer from 1 to 5, or null'],
      validate: [
        {
          validator: (value) => value === null || Number.isInteger(value),
          message: 'rating must be an integer from 1 to 5, or null',
        },
        {
          // function (not arrow) so that "this" is the book document
          validator: function (value) {
            return value === null || value === undefined || this.read === true;
          },
          message: 'rating is allowed only when read is true',
        },
      ],
    },
    tags: {
      type: [
        {
          type: String,
          trim: true,
          lowercase: true,
          minLength: [1, 'each tag must be 1 to 20 characters'],
          maxLength: [20, 'each tag must be 1 to 20 characters'],
        },
      ],
      validate: {
        validator: (value) => value.length <= 5,
        message: 'a book can have at most 5 tags',
      },
    },
  },
  {
    timestamps: true,
    strict: true, // unknown fields are ignored
    toJSON: { transform: transformJSON },
  }
);


bookSchema.index(
  { owner: 1, title: 1, author: 1 },
  { unique: true, collation: { locale: 'en', strength: 2 } }
);

export default mongoose.model('Book', bookSchema);