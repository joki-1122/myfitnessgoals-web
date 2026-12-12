import Image from 'next/image';
import { Benefit } from '@/types/landing';
import { BenefitBullet } from './BenefitBullet';
import { ScrollReveal } from '../ScrollReveal';

interface BenefitSectionProps {
  benefit: Benefit;
  reverse?: boolean;
}

export function BenefitSection({ benefit, reverse = false }: BenefitSectionProps) {
  return (
    <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
      <ScrollReveal className={reverse ? 'lg:order-2' : ''}>
        <div className="mb-4 inline-flex rounded-full border border-primary/20 bg-primary/10 px-4 py-2 text-sm font-normal text-primary dark:bg-primary/20">
          {benefit.eyebrow}
        </div>
        <h3 className="mb-4 max-w-xl font-display text-3xl leading-tight text-foreground md:text-4xl">
          {benefit.title}
        </h3>
        <p className="mb-8 max-w-2xl text-base font-light leading-7 text-muted-foreground md:text-lg">
          {benefit.description}
        </p>
        <div className="space-y-4">
          {benefit.bullets.map((bullet, index) => (
            <BenefitBullet key={index} bullet={bullet} />
          ))}
        </div>
      </ScrollReveal>
      <ScrollReveal className={`relative ${reverse ? 'lg:order-1' : ''}`} delay={200}>
        <div className="relative mx-auto max-w-[270px] md:max-w-[320px]">
          <Image
            src={benefit.imageSrc}
            alt={benefit.imageAlt}
            width={600}
            height={1200}
            className="relative h-auto w-full"
          />
        </div>
      </ScrollReveal>
    </div>
  );
}
