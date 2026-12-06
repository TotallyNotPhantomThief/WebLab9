import express from "express";
import cors from "cors";
import Author from './models/Author.js';
import Book from './models/Books.js';
import mongoose from 'mongoose';
import {validateID} from './middleware/validateID.js';
import { requestLogger } from './middleware/logger.js';
import bcrypt from 'bcrypt';
import User from './models/User.js';
import{GENRES} from './models/Books.js';
import { requireAuth, requireRole, signToken } from './middleware/auth.js';
const app = express();
const PORT = process.env.PORT || 3000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:5173";
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/readinglist';
const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret || jwtSecret.length < 32) {
  console.error('JWT_SECRET is not set or too short');
  process.exit(1);
}
const BCRYPT_COST = 12;
const DUMMY_HASH = await bcrypt.hash('dummy', BCRYPT_COST);
app.use(requestLogger);
app.use(cors({ origin: CLIENT_ORIGIN, exposedHeaders: ['X-Total-Count'] }));
app.use(express.json());
function handleDbError(err, res, next) {
  if (err instanceof mongoose.Error.ValidationError) {
    const details = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ error: 'Validation failed', details });
  }
  if (err instanceof mongoose.Error.CastError) {
    return res.status(400).json({ error: `Invalid value for ${err.path}: ${err.value}` });
  }
  if (err.code === 11000) {
    const fields = Object.keys(err.keyPattern ?? {}).join(' and ');
    return res.status(409).json({ error: `A document with the same ${fields} already exists` });
  }
  next(err);
}

const BOOK_FIELDS = ['title', 'author', 'year', 'genre', 'read', 'rating', 'tags'];
const SORT_FIELDS = ['title', 'year', 'rating', 'createdAt'];
function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
const orDefault = (value, fallback) => (value === undefined ? fallback : value);
async function authorProblem(authorId) {
  if (
    !mongoose.isObjectIdOrHexString(authorId) ||
    !(await Author.exists({ _id: authorId }))
  ) {
    return 'author must be the id of an existing author';
  }
  return null;
}
app.get('/api/books', async (req, res, next) => {
  try {
    
    for (const value of Object.values(req.query)) {
      if (typeof value !== 'string') {
        return res.status(400).json({ error: 'query parameters must not be repeated' });
      }
    }

    const { genre, read, author, tag, q } = req.query;
    const sort = req.query.sort ?? 'createdAt';
    const order = req.query.order ?? 'asc';

    if (genre !== undefined && !GENRES.includes(genre)) {
      return res.status(400).json({ error: `genre must be one of: ${GENRES.join(', ')}` });
    }
    if (read !== undefined && read !== 'true' && read !== 'false') {
      return res.status(400).json({ error: 'read must be true or false' });
    }
    if (author !== undefined && !mongoose.isObjectIdOrHexString(author)) {
      return res.status(400).json({ error: 'author must be a valid author id' });
    }
    if (tag !== undefined && tag.trim() === '') {
      return res.status(400).json({ error: 'tag must not be empty' });
    }
    if (!SORT_FIELDS.includes(sort)) {
      return res.status(400).json({ error: `sort must be one of: ${SORT_FIELDS.join(', ')}` });
    }
    if (order !== 'asc' && order !== 'desc') {
      return res.status(400).json({ error: 'order must be asc or desc' });
    }

    let limit = 10;
    if (req.query.limit !== undefined) {
      limit = Number(req.query.limit);
      if (!/^\d+$/.test(req.query.limit) || limit < 1 || limit > 50) {
        return res.status(400).json({ error: 'limit must be an integer from 1 to 50' });
      }
    }

    let page = 1;
    if (req.query.page !== undefined) {
      page = Number(req.query.page);
      if (!/^[1-9]\d*$/.test(req.query.page)) {
        return res.status(400).json({ error: 'page must be a positive integer' });
      }
    }
    const filter = {owner: req.user._id};
    if (genre !== undefined) filter.genre = genre;
    if (read !== undefined) filter.read = read === 'true';
    if (author !== undefined) filter.author = author;
    if (tag !== undefined) filter.tags = tag.trim().toLowerCase();
    if (q !== undefined && q.trim() !== '') {
      filter.title = new RegExp(escapeRegExp(q.trim()), 'i');
    }
    const direction = order === 'desc' ? -1 : 1;
    const [books, total] = await Promise.all([
      Book.find(filter)
        .collation({ locale: 'en', strength: 2 })
        .sort({ [sort]: direction, _id: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('author', 'name'),
      Book.countDocuments(filter),
    ]);

    res.set('X-Total-Count', String(total));
    res.json(books);
  } catch (err) {
    handleDbError(err, res, next);
  }
});

app.post('/api/auth/register', async (req,res,next) =>{
    try{
        const {email, password} = req.body ?? {};
        const details = [];
        if(typeof email !== 'string') details.push('email must be a string');
        if (typeof password !== 'string') {
      details.push('password must be a string');
    }else{
      if (password.length < 8) details.push('password must be at least 8 characters');
    }
    if(details.length > 0){
        return res.status(400).json({error: 'Validation failed', details});
    }
const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
const user = await User.create({email, passwordHash});
res.status(201).json(user);
}catch(err){
    handleDbError(err,res,next);
}
});
function invalidLogin(res){
  res.set('WWW-Authenticate', 'Bearer');
  return res.status(401).json({error: 'Invalid email or password'});
}
app.post('/api/auth/login', async (req,res,next) =>{
    try{
        const {email, password} = req.body ?? {};
        if(typeof email !== 'string' || typeof password !== 'string'){
          return res.status(400).json({error: 'email and password must be strings'});
        }
   const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+passwordHash');
   const matches= await bcrypt.compare(password,user?user.passwordHash:DUMMY_HASH);
   if(!user || !matches){
    return invalidLogin(res);
   }
   res.json({token: signToken(user),user});
  }catch(err){
    handleDbError(err,res,next);
  }
});

app.get('/api/authors', async (req, res, next) => {
  try {
    const authors = await Author.find().sort({ name: 1 });
    res.json(authors);
  } catch (err) {
    handleDbError(err, res, next);
  }
 });

app.use(['/api/me', '/api/books', '/api/authors', '/api/stats'], requireAuth);
app.get('/api/me', (req,res) =>{
    res.json(req.user);
});
app.get('/api/authors/:id', validateID, async (req, res, next) => {
  try {
    const author = await Author.findById(req.params.id);
    if (!author) {
      return res.status(404).json({ error: `No author with id ${req.params.id}` });
    }
    res.json(author);
  } catch (err) {
    handleDbError(err, res, next);
  }
});


app.post('/api/authors', async (req, res, next) => {
  try {
    const { name, born } = req.body ?? {};
    const author = await Author.create({ name, born });
    res.status(201).location(`/api/authors/${author.id}`).json(author);
  } catch (err) {
    handleDbError(err, res, next);
  }
});
app.patch('/api/authors/:id',requireRole('admin') ,validateID, async (req, res, next) => {
  try {
    const author = await Author.findById(req.params.id);
    if (!author) {
      return res.status(404).json({ error: `No author with id ${req.params.id}` });
    }
const { name, born } = req.body ?? {};
if (name !== undefined) author.name = name;
if (born !== undefined) author.born = born;
 await author.save(); 
 res.json(author);
} catch (err) {
 handleDbError(err, res, next);
}
});


app.delete('/api/authors/:id',requireRole('admin'), validateID, async (req, res, next) => {
  try {
    const author = await Author.findById(req.params.id);
    if (!author) {
      return res.status(404).json({ error: `No author with id ${req.params.id}` });
    }


    const hasBooks = await Book.exists({ author: author._id });
    if (hasBooks) {
      return res.status(409).json({
        error: 'Cannot delete an author who still has books. Delete or reassign their books first',
      });
    }

    await author.deleteOne();
    res.status(204).end();
  } catch (err) {
    handleDbError(err, res, next);
  }
});



app.get('/api/books/:id', validateID, async (req, res, next) => {
  try {
    const book = await Book.findOne({ _id: req.params.id, owner: req.user._id }).populate('author', 'name');
    if (!book) {
      return res.status(404).json({ error: `No book with id ${req.params.id}` });
    }
    res.json(book);
  } catch (err) {
    handleDbError(err, res, next);
  }
});


app.post('/api/books', async (req, res, next) => {
  try {
    const { title, author, year, genre, read, rating, tags } = req.body ?? {};

    if (author !== undefined) {
      const problem = await authorProblem(author);
      if (problem) return res.status(400).json({ error: problem });
    }

    const book = await Book.create({ title, author, year, genre, read, rating, tags });
    await book.populate('author', 'name');
    res.status(201).location(`/api/books/${book.id}`).json(book);
  } catch (err) {
    handleDbError(err, res, next);
  }
});


app.put('/api/books/:id', validateID, async (req, res, next) => {
  try {
    const book = await Book.findOne({ _id: req.params.id, owner: req.user._id });
    if (!book) {
      return res.status(404).json({ error: `No book with id ${req.params.id}` });
    }

    const body = req.body ?? {};
    if (body.author !== undefined) {
      const problem = await authorProblem(body.author);
      if (problem) return res.status(400).json({ error: problem });
    }

    
    book.title = body.title;
    book.author = body.author;
    book.year = body.year;
    book.genre = orDefault(body.genre, 'other');
    book.read = orDefault(body.read, false);
    book.rating = orDefault(body.rating, null);
    book.tags = orDefault(body.tags, []);

    book.markModified('rating'); 
    await book.save();
    await book.populate('author', 'name');
    res.json(book);
  } catch (err) {
    handleDbError(err, res, next);
  }
});

app.patch('/api/books/:id', validateID, async (req, res, next) => {
  try {
    const book = await Book.findOne({ _id: req.params.id, owner: req.user._id });
    if (!book) {
      return res.status(404).json({ error: `No book with id ${req.params.id}` });
    }

    const body = req.body ?? {};
    if (body.author !== undefined) {
      const problem = await authorProblem(body.author);
      if (problem) return res.status(400).json({ error: problem });
    }

    for (const field of BOOK_FIELDS) {
      if (body[field] !== undefined) book[field] = body[field];
    }

    book.markModified('rating'); 
    await book.save();
    await book.populate('author', 'name');
    res.json(book);
  } catch (err) {
    handleDbError(err, res, next);
  }
});


app.delete('/api/books/:id', validateID, async (req, res, next) => {
  try {
    const book = await Book.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
    if (!book) {
      return res.status(404).json({ error: `No book with id ${req.params.id}` });
    }
    res.status(204).end();
  } catch (err) {
    handleDbError(err, res, next);
  }
});


app.get('/api/stats', async (req, res, next) => {
  try {
  
    const books = await Book.find({ owner: req.user._id }).select('genre read rating').lean();

    const read = books.filter((b) => b.read).length;
    const rated = books.filter((b) => b.rating !== null && b.rating !== undefined);

    const averageRating =
      rated.length === 0
        ? null
        : Math.round((rated.reduce((sum, b) => sum + b.rating, 0) / rated.length) * 10) / 10;

    
    const byGenre = books.reduce(
      (acc, b) => ({ ...acc, [b.genre]: (acc[b.genre] || 0) + 1 }),
      {}
    );

    res.json({
      total: books.length,
      read,
      unread: books.length - read,
      averageRating,
      byGenre,
    });
  } catch (err) {
    handleDbError(err, res, next);
  }
});


app.use('/api', (req,res) =>{
    res.status(404).json({error: 'Not found'});
});
app.use((err,req,res,next) =>{
    if(err.type === 'entity.parse.failed'){
        return res.status(400).json({error: "Request body is not valid JSON "});
    }
console.error(err);
res.status(500).json({error: "Something went wrong"});
});



async function start() {
  try {
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 3000 });
    console.log('Connected to MongoDB');
    await Promise.all([Author.init(), Book.init(), User.init()]);
    console.log('Indexes ready');
  } catch (err) {
    console.error(`Could not start: MongoDB at ${MONGODB_URI} failed (${err.message})`);
    process.exit(1);
  }

  app.listen(PORT, () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

start();