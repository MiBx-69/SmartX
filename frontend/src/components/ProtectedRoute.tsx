import { type ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/store/auth';
import { Loader2 } from 'lucide-react';

/** Gates authenticated routes; redirects to /login when unauthenticated. */
export function ProtectedRoute({ children }: { children: ReactNode }) {
  const status = useAuth((s) => s.status);

  if (status === 'idle' || status === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-primary" />
      </div>
    );
  }
  if (status === 'unauthenticated') return <Navigate to="/login" replace />;
  return <>{children}</>;
}
