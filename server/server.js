import express from "express";
import cors from "cors";
import Author from './models/Author.js';
import Book from './models/Book.js';
import mongoose from 'mongoose';
const app = express();
const PORT = process.env.PORT || 3000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:5173";
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/readinglist';
app.use(cors({ origin: CLIENT_ORIGIN, exposedHeaders: ['X-Total-Count'] }));
app.use(express.json());
app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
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
    const filter = {};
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
const start  = (pageNumber - 1) * pageSize;
res.json(result.slice(start,start + pageSize));





app.get('/api/stats', async (req,res)=>{
const booklist = await getAllBooks();
const readOnes = booklist.filter((b) => b.read).length;
const ratings = bookslist.filter((b)=>b.rating !== null);
const avarageRate = ratings.lenght === 0 
? null :  (ratings.reduce((sum,b)=> sum + b.rating,0)) / ratings.lenght;
const genre = books.reduce(
    (acc,b) => ({...acc, [b.genre]: (acc[b.genre] || 0) + 1}),
    {}   
);
res.json(
    {total : booklist.length,
    read: readOnes,
    unread: bookslist.lenght - readOnes,
    avarageRating: avarageRate,
    byGenre: genre
    }
);
});
app.get('/api/crash', async(req,res) =>{
    throw new Error('test');
});  
app.get('/api/authors', async (req, res, next) => {
  try {
    const authors = await Author.find().sort({ name: 1 });
    res.json(authors);
  } catch (err) {
    handleDbError(err, res, next);
  }
 });
app.get('/api/authors/:id', async (req, res, next) => {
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
app.patch('/api/authors/:id', async (req, res, next) => {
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


app.delete('/api/authors/:id', async (req, res, next) => {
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



app.get('/api/books/:id', async (req, res, next) => {
  try {
    const book = await Book.findById(req.params.id).populate('author', 'name');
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


app.put('/api/books/:id', async (req, res, next) => {
  try {
    const book = await Book.findById(req.params.id);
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

app.patch('/api/books/:id', async (req, res, next) => {
  try {
    const book = await Book.findById(req.params.id);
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


app.delete('/api/books/:id', async (req, res, next) => {
  try {
    const book = await Book.findByIdAndDelete(req.params.id);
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
  
    const books = await Book.find().select('genre read rating').lean();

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
        return res.status(400).json({error: "Invalid json"});
    }
console.error(err);
res.status(500).json({error: "Somting went wrong"});
});

async function start() {
    try{
        await mongoose.connect(MONGODB_URI,{serverSelectionTimeoutMS: 3000});
        console.log('Connected to MongoDB');
    } catch (err){
        console.error(`Could not connect to MongoDB at ${MONGODB_URI}: ${err.message}`);
        process.exit(1);
    }
    app.listen(PORT, ()=>{
        console.log(`Server listening on port ${PORT}`);
    });
}

app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body is not valid JSON' });
  }

  console.error(err);
  res.status(500).json({ error: 'Something went wrong' });
});




async function start() {
  try {
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 3000 });
    console.log('Connected to MongoDB');

   
    await Promise.all([Author.init(), Book.init()]);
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