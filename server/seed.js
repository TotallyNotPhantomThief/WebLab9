import mongoose from 'mongoose';
import Author from './models/Author.js';
import Book from './models/Book.js';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/readinglist';

async function seed() {
  await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 3000 });
  await Promise.all([Author.init(), Book.init()]);

  
  await Book.deleteMany({});
  await Author.deleteMany({});

  const authors = await Author.insertMany([
    { name: 'Frank Herbert', born: 1920 },
    { name: 'J.R.R. Tolkien', born: 1892 },
    { name: 'Stephen Hawking', born: 1942 },
    { name: 'Carl Sagan', born: 1934 },
    { name: 'Yuval Noah Harari', born: 1976 }, 
  ]);

  
  const id = Object.fromEntries(authors.map((a) => [a.name, a._id]));

  const books = await Book.insertMany([
    { title: 'Dune', author: id['Frank Herbert'], year: 1965, genre: 'fiction', read: true, rating: 5, tags: ['sci-fi', 'classic'] },
    { title: 'Dune Messiah', author: id['Frank Herbert'], year: 1969, genre: 'fiction', read: true, rating: 4, tags: ['sci-fi'] },
    { title: 'Children of Dune', author: id['Frank Herbert'], year: 1976, genre: 'fiction' },
    { title: 'The Hobbit', author: id['J.R.R. Tolkien'], year: 1937, genre: 'fantasy', read: true, rating: 4, tags: ['classic', 'adventure'] },
    { title: 'The Fellowship of the Ring', author: id['J.R.R. Tolkien'], year: 1954, genre: 'fantasy', read: true, rating: 4 },
    { title: 'The Two Towers', author: id['J.R.R. Tolkien'], year: 1954, genre: 'fantasy' },
    { title: 'A Brief History of Time', author: id['Stephen Hawking'], year: 1988, genre: 'science', read: true, rating: 4, tags: ['physics'] },
    { title: 'Cosmos', author: id['Carl Sagan'], year: 1980, genre: 'science' },
  ]);

  console.log(`Seeded ${authors.length} authors and ${books.length} books`);
}

try {
  await seed();
} catch (err) {
  console.error('Seed failed:', err.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect(); 
}