export default function Loader({ label = 'Loading reports...' }) {
  return (
    <div className="loader-box" role="status" aria-live="polite">
      <div className="spinner" aria-hidden="true" />
      <p>{label}</p>
    </div>
  );
}
