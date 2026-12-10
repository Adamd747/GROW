'use client';
import { useFormStatus } from 'react-dom';

export function SubmitButton({ children, className = 'btn primary', pendingText }: { children: React.ReactNode; className?: string; pendingText?: string }) {
  const { pending } = useFormStatus();
  return (
    <button className={className} disabled={pending} aria-busy={pending}>
      {pending ? (
        <>
          <span className="spin" /> {pendingText ?? 'Saving'}
        </>
      ) : (
        children
      )}
    </button>
  );
}
