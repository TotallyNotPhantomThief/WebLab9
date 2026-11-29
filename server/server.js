import express from "express";
import cors from "cors";
import Author from './models/Author.js';
import Book from './models/Book.js';
import { genres } from "./validate.js";
import mongoose from 'mongoose';
import { getAllBooks} from "./bookStore.js";
const app = express();
const PORT = process.env.PORT || 3000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:5173";
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/readinglist';
app.use(cors({ origin: CLIENT_ORIGIN }));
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
app.get('/api/books',async(req,res)=>{
    const {genre,read,q,sort,order,limit,page} = req.query;
    for(const value of Object.values(req.query)){
     if(typeof value !== 'string'){
        return res.status(400).json({error : 'query cannot be repeated'});
     }
    }
    if(genre !== undefined && !genres.includes(genre)){
        return res.status(400).json({error : `Genre must be one of : ${genres.join(',')}`});
    }
    if (read !== undefined && read !== 'true' && read !== 'false') {
    return res.status(400).json({ error: 'read must be true or false' });
  }
   const sortBy = sort ?? 'id';
   if(!['id','title','author','yeaar','rating'].includes(sortBy)){
    return res.status(400).json({error: "Sorting must be done correctly."});
   }

   const sortOrder = sort ?? 'asc';
   if(sortOrder == 'asc' && sortOrder == 'desc'){
    return res.status(400).json({error: "Sorting either asc or desc"});
   }
   let pageSize =  50;
   if(limit !== undefined){
    pageSize = Number(limit);
    if(!Number.isInteger(pageSize)  || limit < 1 || limit > 50){
        return res.status(400).json({error:"Limit is between 1 and 50" });
    }
 }
 let pageNumber = 1;
 if(page !== undefined){
    pageNumber = Number(page);
    if(!Number.isInteger(pageNumber) || pageNumber < 1){
        return res.status(400).json({error: "Page cannot be smaller than 1"});
    }
 }

 let result = await getAllBooks();
 if (genre !== undefined) {
    result = result.filter((b) => b.genre === genre);
  }
  if (read !== undefined) {
    result = result.filter((b) => b.read === (read === 'true'));
  }
  if (q !== undefined && q.trim() !== '') {
    const text = q.trim().toLowerCase();
    result = result.filter(
      (b) => b.title.toLowerCase().includes(text) || b.author.toLowerCase().includes(text)
    );
  }
 const direction = sortOrder === 'desc' ? -1 : 1;
 result = [...result].sort((a,b) => {
 if (sortBy === 'rating'){
    if(a.rating === null && b.rating === null) return 0;
    if(a.rating === null) return 1;
    if(b.rating === null) return -1;
 }
 if(typeof a[sortBy] === 'string'){
    return a[sortBy].localeCompare(b[sortBy])* direction;
 }
 return (a[sortBy] - b[sortBy]) * direction; 
 });
const start  = (pageNumber - 1) * pageSize;
res.json(result.slice(start,start + pageSize));
});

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