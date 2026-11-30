export default function Pagination({ page, total, pageSize, onChange }) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div>
      <button onClick={() => onChange(page - 1)} disabled={page <= 1}>
        Previous
      </button>
      <span>
        {' '}Page {page} of {totalPages} ({total} books){' '}
      </span>
      <button onClick={() => onChange(page + 1)} disabled={page >= totalPages}>
        Next
      </button>
    </div>
  );
}