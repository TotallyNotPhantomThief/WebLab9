import { useState } from 'react';

export default function AuthorPanel({ authors, busy, isAdmin, onAdd, onDelete }) {
  const [name, setName] = useState('');
  const [born, setBorn] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    const ok = await onAdd({
      name,
      born: born === '' ? undefined : Number(born), // undefined is left out of the JSON
    });
    if (ok) {
      setName('');
      setBorn('');
    }
  }

  return (
    <div>
      <h2>Authors</h2>

      <form onSubmit={handleSubmit}>
        <input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
        <input
          type="number"
          placeholder="Born (optional)"
          value={born}
          onChange={(e) => setBorn(e.target.value)}
        />
        <button type="submit" disabled={busy}>
          {busy ? 'Saving...' : 'Add author'}
        </button>
      </form>

      <ul>
        {authors.map((author) => (
          <li key={author.id}>
            {author.name}
            {author.born ? ` (born ${author.born})` : ''}{' '}
            {isAdmin&& (
            <button onClick={() => onDelete(author)} disabled={busy}>
              Delete
            </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}