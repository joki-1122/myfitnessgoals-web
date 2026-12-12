import { ReactNode } from 'react';

interface SectionProps {
  children: ReactNode;
  className?: string;
  id?: string;
  'aria-labelledby'?: string;
  'aria-label'?: string;
}

export function Section({
  children,
  className = '',
  id,
  'aria-labelledby': ariaLabelledBy,
  'aria-label': ariaLabel,
}: SectionProps) {
  return (
    <section
      id={id}
      className={`py-14 md:py-20 ${className}`}
      aria-labelledby={ariaLabelledBy}
      aria-label={ariaLabel}
    >
      {children}
    </section>
  );
}
