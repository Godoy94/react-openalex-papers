interface LoadingProps {
  label?: string;
  rows?: number;
}

export function LoadingState({ label = "Carregando…", rows = 4 }: LoadingProps) {
  return (
    <div className="status" role="status" aria-live="polite">
      <span className="sr-only">{label}</span>
      <div className="skeleton-list" aria-hidden="true">
        {Array.from({ length: rows }, (_, i) => (
          <div className="skeleton" key={i} />
        ))}
      </div>
    </div>
  );
}

interface ErrorProps {
  message: string;
  onRetry: () => void;
}

export function ErrorState({ message, onRetry }: ErrorProps) {
  return (
    <div className="status status-error" role="alert">
      <p>{message}</p>
      <button type="button" className="btn" onClick={onRetry}>
        Tentar novamente
      </button>
    </div>
  );
}

export function EmptyState({ title, description }: { title: string; description?: string }) {
  return (
    <div className="status status-empty">
      <p className="status-title">{title}</p>
      {description && <p className="muted">{description}</p>}
    </div>
  );
}
