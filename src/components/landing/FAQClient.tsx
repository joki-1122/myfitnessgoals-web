'use client';

import { Disclosure, DisclosureButton, DisclosurePanel } from '@headlessui/react';
import { ChevronDown } from 'lucide-react';

interface FAQItem {
  question: string;
  answer: string;
}

interface FAQClientProps {
  items: FAQItem[];
}

export function FAQClient({ items }: FAQClientProps) {
  return (
    <div className="mx-auto max-w-5xl">
      <div className="grid gap-4 lg:grid-cols-2">
        {items.map((item, index) => (
          <Disclosure key={index}>
            {({ open }) => (
              <div
                className={`h-fit overflow-hidden rounded-lg border bg-card transition-all duration-200 ${open ? 'border-primary/30 shadow-card' : 'border-border shadow-subtle'}`}
              >
                <DisclosureButton className="flex w-full items-center justify-between px-5 py-5 text-left md:px-6">
                  <h3 className="pr-4 text-base font-light text-foreground">{item.question}</h3>
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary transition-all duration-200 ${open ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  >
                    <ChevronDown className="h-4 w-4" />
                  </div>
                </DisclosureButton>
                <DisclosurePanel className="px-5 pb-5 font-light leading-7 text-muted-foreground md:px-6">
                  <div>{item.answer}</div>
                </DisclosurePanel>
              </div>
            )}
          </Disclosure>
        ))}
      </div>
    </div>
  );
}
