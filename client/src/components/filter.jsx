import { GENRES } from './BookForm.jsx';

export default function Filters({ filters, authors, onChange }) {
  function handleChange(e) {
   
    onChange({ ...filters, [e.target.name]: e.target.value, page: 1 });
  }

  return (
    <div>
      <input
        name="q"
        placeholder="Search title"
        value={filters.q}
        onChange={handleChange}
      />

      <select name="genre" value={filters.genre} onChange={handleChange}>
        <option value="">All genres</option>
        {GENRES.map((g) => (
          <option key={g} value={g}>{g}</option>
        ))}
      </select>

      <select name="read" value={filters.read} onChange={handleChange}>
        <option value="">Read and unread</option>
        <option value="true">Read</option>
        <option value="false">Unread</option>
      </select>

      <select name="author" value={filters.author} onChange={handleChange}>
        <option value="">All authors</option>
        {authors.map((a) => (
          <option key={a.id} value={a.id}>{a.name}</option>
        ))}
      </select>

      <input
        name="tag"
        placeholder="Tag"
        value={filters.tag}
        onChange={handleChange}
      />

      <select name="sort" value={filters.sort} onChange={handleChange}>
        <option value="">Sort by date added</option>
        <option value="title">Title</option>
        <option value="year">Year</option>
        <option value="rating">Rating</option>
      </select>

      <select name="order" value={filters.order} onChange={handleChange}>
        <option value="asc">Ascending</option>
        <option value="desc">Descending</option>
      </select>
    </div>
  );
}