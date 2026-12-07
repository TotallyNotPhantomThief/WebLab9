import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import Author from './models/Author.js';
import Book from './models/Books.js';
import User from './models/User.js';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/readinglist';
const SEED_PASSWORD = process.env.SEED_PASSWORD;

async function seed() {
  
  if (!SEED_PASSWORD || SEED_PASSWORD.length < 8) {
    throw new Error('SEED_PASSWORD is missing or shorter than 8 characters. Set it in server/.env');
  }

  await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 3000 });
  await Promise.all([Author.init(), Book.init(), User.init()]);

 
  await Book.deleteMany({});
  await Author.deleteMany({});
  await User.deleteMany({});

  const passwordHash = await bcrypt.hash(SEED_PASSWORD, 12);

  const [alice, bob] = await User.insertMany([
    { email: 'alice@example.com', passwordHash },
    { email: 'bob@example.com', passwordHash },
    { email: 'admin@example.com', passwordHash, role: 'admin' },
  ]);

  const authors = await Author.insertMany([
    { name: 'Frank Herbert', born: 1920 },
    { name: 'J.R.R. Tolkien', born: 1892 },
    { name: 'Stephen Hawking', born: 1942 },
    { name: 'Carl Sagan', born: 1934 },
    { name: 'Yuval Noah Harari', born: 1976 }, 
  ]);
  const a = Object.fromEntries(authors.map((x) => [x.name, x._id]));

  
  const books = await Book.insertMany([
    { owner: alice._id, title: 'Dune', author: a['Frank Herbert'], year: 1965, genre: 'fiction', read: true, rating: 5, tags: ['sci-fi', 'classic'] },
    { owner: alice._id, title: 'Dune Messiah', author: a['Frank Herbert'], year: 1969, genre: 'fiction', read: true, rating: 4 },
    { owner: alice._id, title: 'The Hobbit', author: a['J.R.R. Tolkien'], year: 1937, genre: 'fantasy', read: true, rating: 4, tags: ['adventure'] },
    { owner: alice._id, title: 'Cosmos', author: a['Carl Sagan'], year: 1980, genre: 'science' },
    { owner: bob._id, title: 'Dune', author: a['Frank Herbert'], year: 1965, genre: 'fiction', read: true, rating: 3, tags: ['sci-fi'] },
    { owner: bob._id, title: 'The Fellowship of the Ring', author: a['J.R.R. Tolkien'], year: 1954, genre: 'fantasy', read: true, rating: 4 },
    { owner: bob._id, title: 'A Brief History of Time', author: a['Stephen Hawking'], year: 1988, genre: 'science', read: true, rating: 5, tags: ['physics'] },
    { owner: bob._id, title: 'The Two Towers', author: a['J.R.R. Tolkien'], year: 1954, genre: 'fantasy' },
  ]);

  console.log(`Seeded 3 users, ${authors.length} authors and ${books.length} books`);
}

try {
  await seed();
} catch (err) {
  console.error('Seed failed:', err.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect(); 
}