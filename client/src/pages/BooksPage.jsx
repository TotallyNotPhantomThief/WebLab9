import { useEffect, useState } from 'react';
import { getBooks, getStats, createBook, replaceBook, updateBook, deleteBook } from '../api/books.js';
import { getAuthors, createAuthor, deleteAuthor } from '../api/authors.js';
import Filters from '../components/Filters.jsx';
import BookList from '../components/BookList.jsx';
import BookForm from '../components/BookForm.jsx';
import AuthorPanel from '../components/AuthorPanel.jsx';
import Pagination from '../components/Pagination.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import Stats from '../components/Stats.jsx';
import { useAuth } from '../AuthContext.jsx';
const PAGE_SIZE = 5; 

export default function App() {
  const { user, logout } = useAuth();
  const isAdmin = user.role === 'admin';
  const [books, setBooks] = useState([]);
  const [total, setTotal] = useState(0);
  const [stats, setStats] = useState(null);
  const [authors, setAuthors] = useState([]);
  const [filters, setFilters] = useState({
    q: '', genre: '', read: '', author: '', tag: '',
    sort: '', order: 'asc', page: 1, limit: PAGE_SIZE,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState(null); 
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');

    const query = { ...filters, q: filters.q.trim(), tag: filters.tag.trim() };

    getBooks(query, controller.signal)
      .then(({ books, total }) => {
        setBooks(books);
        setTotal(total);
        setLoading(false);
      })
      .catch((err) => {
        if (err.name === 'AbortError') return; 
        setError(err.message);
        setLoading(false);
      });

    return () => controller.abort();
  }, [filters, refreshKey]);

  useEffect(() => {
    const controller = new AbortController();

    getStats(controller.signal)
      .then(setStats)
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setStats(null);
      });

    getAuthors(controller.signal)
      .then(setAuthors)
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setAuthors([]);
      });

    return () => controller.abort();
  }, [refreshKey]);

  async function runAction(action, after) {
    setBusy(true);
    setActionError(null);
    try {
      await action();
      if (after) after();
      setRefreshKey((k) => k + 1);
      return true;
    } catch (err) {
      setActionError({ message: err.message, details: err.details ?? [] });
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function handleSave(data) {
    const ok = await runAction(
      () => (editing ? replaceBook(editing.id, data) : createBook(data)),
      () => setEditing(null)
    );
    return ok;
  }

  function handleToggleRead(book) {
    const changes = book.read ? { read: false, rating: null } : { read: true };
    runAction(() => updateBook(book.id, changes));
  }

  function handleRate(book, value) {
    runAction(() => updateBook(book.id, { rating: value === '' ? null : Number(value) }));
  }

  function handleDeleteBook(book) {
    if (!window.confirm(`Delete "${book.title}"?`)) return;
    runAction(
      () => deleteBook(book.id),
      () => {
        if (editing?.id === book.id) setEditing(null);
        if (books.length === 1 && filters.page > 1) {
          setFilters({ ...filters, page: filters.page - 1 });
        }
      }
    );
  }

  function handleAddAuthor(data) {
    return runAction(() => createAuthor(data));
  }

  function handleDeleteAuthor(author) {
    if (!window.confirm(`Delete author "${author.name}"?`)) return;
    runAction(
      () => deleteAuthor(author.id),
      () => {
        if (filters.author === author.id) {
          setFilters({ ...filters, author: '', page: 1 });
        }
      }
    );
  }

  return (
    <div>
      <h1>Reading List</h1>
       <p>
        Signed in as {user.email} ({user.role}){' '}
        <button onClick={logout}>Log out</button>
      </p>
      <Stats stats={stats} />

      <ErrorMessage error={actionError} />

      <AuthorPanel
        authors={authors}
        busy={busy}
        isAdmin={isAdmin}
        onAdd={handleAddAuthor}
        onDelete={handleDeleteAuthor}
      />

      <BookForm
        key={editing ? editing.id : 'new'}
        book={editing}
        authors={authors}
        saving={busy}
        onSave={handleSave}
        onCancel={() => setEditing(null)}
      />

      <Filters filters={filters} authors={authors} onChange={setFilters} />

      <BookList
        books={books}
        loading={loading}
        error={error}
        busy={busy}
        onToggleRead={handleToggleRead}
        onRate={handleRate}
        onEdit={setEditing}
        onDelete={handleDeleteBook}
      />

      <Pagination
        page={filters.page}
        total={total}
        pageSize={PAGE_SIZE}
        onChange={(page) => setFilters({ ...filters, page })}
      />
    </div>
  );
}