'use client';

export default function AppError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="empty" role="alert">
      <h3>Something went wrong</h3>
      <p>That didn’t load. Check your connection and try again.</p>
      <button className="btn primary" onClick={reset}>Try again</button>
    </div>
  );
}
