'use client';

import { useState } from 'react';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, Play, Send } from 'lucide-react';
import { toast } from 'sonner';
import {
  runSubscriptionReminders,
  runWeeklyMeasurementReminders,
  runPortfolioActivationCampaign,
  runContractExpiration,
  runSessionReminders,
  runMissedSessionAlerts,
  runProgramCompletion,
  runInactiveClientsSummaries,
  runContractEndingReminders,
  sendTestSubscriptionReminder,
  type TestSubscriptionReminderResult,
} from '@/lib/adminServices';

function describeError(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const detail = err.response?.data as { message?: string; error?: string } | undefined;
    return detail?.message ?? detail?.error ?? err.message;
  }
  if (err instanceof Error) return err.message;
  return 'Unexpected error';
}

/** Renders a small key/value result area under a job button. */
function ResultArea({ entries }: { entries: Array<[string, string | number]> }) {
  return (
    <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 rounded-md border border-border/60 bg-secondary/30 px-3 py-2 text-sm">
      {entries.map(([key, value]) => (
        <div key={key} className="contents">
          <dt className="text-muted-foreground capitalize">{key.replace(/_/g, ' ')}</dt>
          <dd className="text-right font-medium tabular-nums">{String(value)}</dd>
        </div>
      ))}
    </dl>
  );
}

function JobCard({
  title,
  description,
  buttonLabel,
  onRun,
}: {
  title: string;
  description: string;
  buttonLabel: string;
  onRun: () => Promise<Array<[string, string | number]>>;
}) {
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<Array<[string, string | number]> | null>(null);

  const handleRun = async () => {
    setRunning(true);
    try {
      const entries = await onRun();
      setResult(entries);
      const summary = entries.map(([k, v]) => `${k.replace(/_/g, ' ')}: ${v}`).join(', ');
      toast.success(`${title} complete`, { description: summary });
    } catch (err) {
      toast.error(`${title} failed`, { description: describeError(err) });
    } finally {
      setRunning(false);
    }
  };

  return (
    <Card className="rounded-xl bg-card border border-border/60 shadow-none">
      <CardHeader>
        <CardTitle className="text-[15px] font-medium">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <Button onClick={handleRun} disabled={running} className="rounded-full">
          {running ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Play className="mr-2 h-4 w-4" />
          )}
          {buttonLabel}
        </Button>
        {result && <ResultArea entries={result} />}
      </CardContent>
    </Card>
  );
}

export function JobsQaTab({ token }: { token: string }) {
  const [email, setEmail] = useState('');
  const [accountId, setAccountId] = useState('');
  const [sending, setSending] = useState(false);
  const [testResult, setTestResult] = useState<TestSubscriptionReminderResult | null>(null);
  const [testError, setTestError] = useState<string | null>(null);

  const handleSendTest = async () => {
    setTestError(null);
    const trimmedEmail = email.trim();
    const trimmedAccountId = accountId.trim();
    if (!trimmedEmail && !trimmedAccountId) {
      setTestError('Enter an email or an account ID.');
      return;
    }

    setSending(true);
    setTestResult(null);
    try {
      const body: { account_id?: string; email?: string } = {};
      if (trimmedAccountId) body.account_id = trimmedAccountId;
      if (trimmedEmail) body.email = trimmedEmail;
      const data = await sendTestSubscriptionReminder(token, body);
      setTestResult(data);
      toast.success(data.sent ? 'Test push sent' : 'Test push not sent', {
        description: data.sent
          ? `Account ${data.account_id}${
              data.token_registered === false ? ' (no device token registered)' : ''
            }`
          : 'The backend reported the push was not sent.',
      });
    } catch (err) {
      const message = describeError(err);
      setTestError(message);
      toast.error('Test push failed', { description: message });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="rounded-xl bg-card border border-border/60 shadow-none">
        <CardHeader>
          <CardTitle className="text-[15px] font-medium">How to verify</CardTitle>
          <CardDescription>
            After triggering a job or test push, confirm all three QA signals:
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            <li>Push notification arrives on the target device.</li>
            <li>The corresponding flag / record is set in the database.</li>
            <li>The expected line appears in the backend log.</li>
          </ul>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <JobCard
          title="Subscription Reminders"
          description="Scan accounts and send subscription reminder pushes to those due."
          buttonLabel="Run subscription reminders"
          onRun={async () => {
            const r = await runSubscriptionReminders(token);
            return [
              ['scanned', r.scanned],
              ['notified', r.notified],
              ['failed', r.failed],
            ];
          }}
        />

        <JobCard
          title="Weekly Measurement Reminders"
          description="Remind eligible clients to log their weekly measurements."
          buttonLabel="Run weekly measurement reminders"
          onRun={async () => {
            const r = await runWeeklyMeasurementReminders(token);
            return [
              ['scanned_clients', r.scanned_clients],
              ['eligible_clients', r.eligible_clients],
              ['notified_clients', r.notified_clients],
              ['cutoff', r.cutoff],
            ];
          }}
        />

        <JobCard
          title="Portfolio Activation Campaign"
          description="Nudge eligible trainers to activate their public portfolio."
          buttonLabel="Run portfolio activation campaign"
          onRun={async () => {
            const r = await runPortfolioActivationCampaign(token);
            return [
              ['scanned_trainers', r.scanned_trainers],
              ['eligible_trainers', r.eligible_trainers],
              ['notified_trainers', r.notified_trainers],
            ];
          }}
        />

        <JobCard
          title="Session Reminders"
          description="Remind clients about a scheduled program session tomorrow (client timezone)."
          buttonLabel="Run session reminders"
          onRun={async () => {
            const r = await runSessionReminders(token);
            return [
              ['scanned_sessions', r.scanned_sessions],
              ['notified_sessions', r.notified_sessions],
            ];
          }}
        />

        <JobCard
          title="Missed Session Alerts"
          description="Tell trainers about scheduled sessions their clients missed (last 2 days, once per session)."
          buttonLabel="Run missed-session alerts"
          onRun={async () => {
            const r = await runMissedSessionAlerts(token);
            return [
              ['scanned_sessions', r.scanned],
              ['notified_trainers', r.notified],
            ];
          }}
        />

        <JobCard
          title="Program Completion"
          description="Mark active programs completed once no session is left dated today or later (client timezone). Runs hourly."
          buttonLabel="Run program completion"
          onRun={async () => {
            const r = await runProgramCompletion(token);
            return [['completed', r.completed]];
          }}
        />

        <JobCard
          title="Quiet Clients Summary"
          description="Send the opt-in summary of clients inactive for 5+ days (once per trainer per day)."
          buttonLabel="Run quiet-clients summary"
          onRun={async () => {
            const r = await runInactiveClientsSummaries(token);
            return [
              ['opted_in_trainers', r.scanned],
              ['notified_trainers', r.notified],
            ];
          }}
        />

        <JobCard
          title="Contract Ending Reminders"
          description="Remind trainer and client 7 days and 1 day before a contract ends (once per stage)."
          buttonLabel="Run contract-ending reminders"
          onRun={async () => {
            const r = await runContractEndingReminders(token);
            return [
              ['scanned_contracts', r.scanned],
              ['notified', r.notified],
            ];
          }}
        />

        <JobCard
          title="Contract Expiration"
          description="Process affiliate contracts that have expired."
          buttonLabel="Run contract expiration"
          onRun={async () => {
            const r = await runContractExpiration(token);
            return [['count', r.count]];
          }}
        />
      </div>

      <Card className="rounded-xl bg-card border border-border/60 shadow-none">
        <CardHeader>
          <CardTitle className="text-[15px] font-medium">Test Subscription Reminder Push</CardTitle>
          <CardDescription>
            Send a single targeted subscription reminder to a specific account. Provide an email or
            an account ID (at least one is required).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="test-email">Email</Label>
              <Input
                id="test-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="user@example.com"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="test-account-id">Account ID</Label>
              <Input
                id="test-account-id"
                value={accountId}
                onChange={(event) => setAccountId(event.target.value)}
                placeholder="optional account UUID"
              />
            </div>
          </div>

          {testError && <p className="text-sm text-destructive">{testError}</p>}

          <Button onClick={handleSendTest} disabled={sending} className="rounded-full">
            {sending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Send className="mr-2 h-4 w-4" />
            )}
            Send test push
          </Button>

          {testResult && (
            <ResultArea
              entries={[
                ['account_id', testResult.account_id],
                ['sent', testResult.sent ? 'yes' : 'no'],
                [
                  'token_registered',
                  testResult.token_registered === undefined
                    ? 'unknown'
                    : testResult.token_registered
                      ? 'yes'
                      : 'no',
                ],
              ]}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
