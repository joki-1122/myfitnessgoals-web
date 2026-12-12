'use client';

import { useState } from 'react';
import { CheckCircle2, LoaderCircle, Mail, MessageSquare, Send, UserRound } from 'lucide-react';

type ContactMessages = {
  nameLabel: string;
  namePlaceholder: string;
  emailLabel: string;
  emailPlaceholder: string;
  subjectLabel: string;
  subjectPlaceholder: string;
  subjectGeneral: string;
  subjectPartnership: string;
  subjectTrainer: string;
  subjectFeedback: string;
  subjectOther: string;
  messageLabel: string;
  messagePlaceholder: string;
  submit: string;
  sending: string;
  successTitle: string;
  successMessage: string;
  sendAnother: string;
  errorFallback: string;
  errorDefault: string;
};

interface ContactFormClientProps {
  messages: ContactMessages;
}

export function ContactFormClient({ messages }: ContactFormClientProps) {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('loading');
    setErrorMessage('');

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        throw new Error(messages.errorFallback);
      }

      setStatus('success');
      setFormData({ name: '', email: '', subject: '', message: '' });
    } catch (error) {
      setStatus('error');
      setErrorMessage(error instanceof Error ? error.message : messages.errorDefault);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="rounded-lg border border-border bg-card p-6 shadow-card md:p-10">
        {status === 'success' ? (
          <div className="text-center py-8">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-success/10 text-success">
              <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
            </div>
            <h3 className="text-2xl font-light text-foreground mb-2">{messages.successTitle}</h3>
            <p className="text-muted-foreground mb-6">{messages.successMessage}</p>
            <button
              onClick={() => setStatus('idle')}
              className="rounded-full px-4 py-2 text-primary font-normal transition-colors hover:bg-primary/10"
            >
              {messages.sendAnother}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid sm:grid-cols-2 gap-6">
              <div>
                <label htmlFor="name" className="mb-2 block text-sm font-normal text-foreground">
                  {messages.nameLabel}
                </label>
                <div className="relative group">
                  <div className="absolute top-1/2 left-4 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-primary">
                    <UserRound className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    placeholder={messages.namePlaceholder}
                    className="h-12 w-full rounded-xl border border-transparent bg-muted pr-4 pl-12 text-foreground transition-all placeholder:text-muted-foreground focus:border-primary focus:bg-card focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="email" className="mb-2 block text-sm font-normal text-foreground">
                  {messages.emailLabel}
                </label>
                <div className="relative group">
                  <div className="absolute top-1/2 left-4 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-primary">
                    <Mail className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    placeholder={messages.emailPlaceholder}
                    className="h-12 w-full rounded-xl border border-transparent bg-muted pr-4 pl-12 text-foreground transition-all placeholder:text-muted-foreground focus:border-primary focus:bg-card focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="subject" className="mb-2 block text-sm font-normal text-foreground">
                {messages.subjectLabel}
              </label>
              <select
                id="subject"
                name="subject"
                value={formData.subject}
                onChange={handleChange}
                required
                className="h-12 w-full cursor-pointer appearance-none rounded-xl border border-transparent bg-muted px-4 text-foreground transition-all focus:border-primary focus:bg-card focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="">{messages.subjectPlaceholder}</option>
                <option value="General Inquiry">{messages.subjectGeneral}</option>
                <option value="Partnership">{messages.subjectPartnership}</option>
                <option value="Trainer Interest">{messages.subjectTrainer}</option>
                <option value="Feedback">{messages.subjectFeedback}</option>
                <option value="Other">{messages.subjectOther}</option>
              </select>
            </div>

            <div>
              <label htmlFor="message" className="mb-2 block text-sm font-normal text-foreground">
                {messages.messageLabel}
              </label>
              <div className="relative group">
                <div className="absolute top-4 left-4 text-muted-foreground transition-colors group-focus-within:text-primary">
                  <MessageSquare className="h-5 w-5" aria-hidden="true" />
                </div>
                <textarea
                  id="message"
                  name="message"
                  value={formData.message}
                  onChange={handleChange}
                  required
                  rows={5}
                  placeholder={messages.messagePlaceholder}
                  className="w-full resize-none rounded-xl border border-transparent bg-muted py-4 pr-4 pl-12 text-foreground transition-all placeholder:text-muted-foreground focus:border-primary focus:bg-card focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
            </div>

            {status === 'error' && (
              <div className="rounded-xl border border-error/20 bg-error/10 p-4">
                <p className="text-error text-sm font-medium">{errorMessage}</p>
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={status === 'loading'}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-8 text-sm font-medium text-primary-foreground shadow-subtle transition-all duration-200 hover:-translate-y-0.5 hover:bg-primary-hover hover:shadow-card disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:text-base"
              >
                {status === 'loading' ? (
                  <>
                    <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden="true" />
                    {messages.sending}
                  </>
                ) : (
                  <>
                    <Send className="h-5 w-5" aria-hidden="true" />
                    {messages.submit}
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
