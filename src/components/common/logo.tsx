import { BrainCircuit } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/dashboard" className={cn("flex items-center gap-2", className)} aria-label="Back to homepage">
      <BrainCircuit className="h-8 w-8 text-primary" />
      <h1 className="font-headline text-2xl font-bold text-foreground">
        Ziiic
      </h1>
    </Link>
  );
}
