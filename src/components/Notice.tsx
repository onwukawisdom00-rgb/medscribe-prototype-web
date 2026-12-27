import type { ReactNode } from 'react';

/** An error or message, with a Retry button when there is something to retry. */
export function ErrorBox({ message, onRetry, retryLabel = 'Try again' }: { message: string; onRetry?: () => void; retryLabel?: string }) {
  return (
    <div className="notice bad" role="alert">
      <p>{message}</p>
      {onRetry && <button className="btn small" type="button" onClick={onRetry}>{retryLabel}</button>}
    </div>
  );
}

export function Loading({ text = 'Loading...' }: { text?: string }) {
  return <p className="loading" role="status" aria-live="polite"><span className="spinner" aria-hidden="true" />{text}</p>;
}

export function Info({ children }: { children: ReactNode }) {
  return <div className="notice info">{children}</div>;
}
