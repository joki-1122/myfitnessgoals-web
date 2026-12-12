import { BenefitBulletItem } from '@/types/landing';

interface BenefitBulletProps {
  bullet: BenefitBulletItem;
}

export function BenefitBullet({ bullet }: BenefitBulletProps) {
  return (
    <div className="flex gap-4 rounded-lg border border-border bg-card p-5 shadow-subtle transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-card">
      <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        {bullet.icon}
      </div>
      <div>
        <h4 className="mb-1 text-base font-light text-foreground">{bullet.title}</h4>
        <p className="text-sm font-light leading-6 text-muted-foreground">{bullet.description}</p>
      </div>
    </div>
  );
}
