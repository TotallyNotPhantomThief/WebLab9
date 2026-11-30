export default function ErrorMessage({ error }) {
  if (!error) return null;

  return (
    <div role="alert">
      <p>Error: {error.message}</p>
      {error.details.length > 0 && (
        <ul>
          {error.details.map((detail, i) => (
            <li key={`${i}-${detail}`}>{detail}</li>
          ))}
        </ul>
      )}
    </div>
  );
}