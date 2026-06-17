import { useNavigate } from 'react-router-dom';
import { Hammer, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/Button';

/** Placeholder for features delivered in later phases (referral, deposit, etc.). */
export default function ComingSoon({ title }: { title: string }) {
  const navigate = useNavigate();
  return (
    <div className="flex flex-col items-center gap-4 py-20 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-soft text-primary">
        <Hammer className="h-8 w-8" />
      </span>
      <div>
        <h1 className="text-lg font-bold text-ink">{title}</h1>
        <p className="mt-1 text-sm text-muted">Coming in an upcoming release.</p>
      </div>
      <Button variant="secondary" onClick={() => navigate('/')}>
        <ArrowLeft className="h-4 w-4" /> Home
      </Button>
    </div>
  );
}
