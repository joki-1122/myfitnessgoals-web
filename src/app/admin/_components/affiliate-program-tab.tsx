'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, Pencil, Search, Send, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import {
  cancelAffiliateInvitation,
  getAdminAffiliateInvites,
  getAdminTrainers,
  inviteTrainerToAffiliateProgram,
} from '@/lib/adminServices';
import type { AdminAffiliateInvite } from '@/lib/adminServices';
import type { Trainer } from '@/models/trainer';
import { PaginationControls, formatDateTime } from './_billing-shared';

const PAGE_SIZE = 20;
const TRAINER_PAGE_SIZE = 50;

function formatShortDate(value?: string) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return formatDateTime(value);
}

function formatPercentage(value: number) {
  return `${value.toFixed(2)}%`;
}

export function AffiliateProgramTab({
  token,
  tableMaxHeight,
}: {
  token: string;
  tableMaxHeight: string;
}) {
  const t = useTranslations('AdminAffiliate');
  const [trainerSearch, setTrainerSearch] = useState('');
  const [trainers, setTrainers] = useState<Trainer[]>([]);
  const [selectedTrainerId, setSelectedTrainerId] = useState('');
  const [commissionPercentage, setCommissionPercentage] = useState('10.00');
  const [contractTerms, setContractTerms] = useState(t('default_contract'));
  const [trainerLoading, setTrainerLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const trainerSearchRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [invites, setInvites] = useState<AdminAffiliateInvite[]>([]);
  const [invitePage, setInvitePage] = useState(1);
  const [inviteTotalPages, setInviteTotalPages] = useState(1);
  const [inviteSearch, setInviteSearch] = useState('');
  const [inviteStatus, setInviteStatus] = useState('all');
  const [invitesLoading, setInvitesLoading] = useState(false);

  // Edit / cancel state
  const [editingInvite, setEditingInvite] = useState<AdminAffiliateInvite | null>(null);
  const [cancelTarget, setCancelTarget] = useState<AdminAffiliateInvite | null>(null);
  const [canceling, setCanceling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  const selectedTrainer = useMemo(
    () => trainers.find((trainer) => trainer.id === selectedTrainerId),
    [selectedTrainerId, trainers],
  );

  const loadTrainers = useCallback(
    async (search: string) => {
      setTrainerLoading(true);
      try {
        const data = await getAdminTrainers(token, 1, TRAINER_PAGE_SIZE, search || undefined);
        setTrainers(data.items);
      } finally {
        setTrainerLoading(false);
      }
    },
    [token],
  );

  const loadInvites = useCallback(
    async (page: number, search: string, status: string) => {
      setInvitesLoading(true);
      try {
        const data = await getAdminAffiliateInvites(
          token,
          page,
          PAGE_SIZE,
          search || undefined,
          status,
        );
        setInvites(data.items);
        setInviteTotalPages(data.total_pages);
      } finally {
        setInvitesLoading(false);
      }
    },
    [token],
  );

  useEffect(() => {
    loadTrainers('');
  }, [loadTrainers]);

  useEffect(() => {
    loadInvites(invitePage, inviteSearch, inviteStatus);
  }, [invitePage, inviteSearch, inviteStatus, loadInvites]);

  useEffect(() => {
    return () => {
      if (trainerSearchRef.current) clearTimeout(trainerSearchRef.current);
    };
  }, []);

  const handleTrainerSearch = (value: string) => {
    setTrainerSearch(value);
    if (trainerSearchRef.current) clearTimeout(trainerSearchRef.current);
    trainerSearchRef.current = setTimeout(() => loadTrainers(value), 300);
  };

  const resetForm = () => {
    setSelectedTrainerId('');
    setCommissionPercentage('10.00');
    setContractTerms(t('default_contract'));
    setEditingInvite(null);
    setError(null);
  };

  const handleStartEdit = (invite: AdminAffiliateInvite) => {
    setEditingInvite(invite);
    setSelectedTrainerId(invite.trainer_id);
    setCommissionPercentage(invite.commission_percentage.toFixed(2));
    setContractTerms(invite.contract_terms || t('default_contract'));
    setError(null);
  };

  const handleInvite = async () => {
    setError(null);
    if (!selectedTrainerId) {
      setError(t('select_trainer_error'));
      return;
    }
    if (!contractTerms.trim()) {
      setError(t('contract_required_error'));
      return;
    }
    const parsedCommission = Number.parseFloat(commissionPercentage);
    if (!Number.isFinite(parsedCommission) || parsedCommission < 0 || parsedCommission > 20) {
      setError(t('commission_required_error'));
      return;
    }

    setSaving(true);
    try {
      await inviteTrainerToAffiliateProgram(
        token,
        selectedTrainerId,
        contractTerms,
        parsedCommission,
      );
      resetForm();
      await loadInvites(1, inviteSearch, inviteStatus);
      setInvitePage(1);
    } catch (err) {
      // Do NOT clear the invites list on error — keep the previously visible rows.
      if (axios.isAxiosError(err) && err.response?.status === 409) {
        setError(t('cannot_reinvite_active'));
      } else {
        setError(t('save_error'));
      }
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelError(null);
    setCanceling(true);
    try {
      await cancelAffiliateInvitation(token, cancelTarget.id);
      // If we were editing the cancelled row, exit edit mode
      if (editingInvite?.id === cancelTarget.id) resetForm();
      setCancelTarget(null);
      await loadInvites(invitePage, inviteSearch, inviteStatus);
    } catch {
      setCancelError(t('cancel_error'));
    } finally {
      setCanceling(false);
    }
  };

  const isEditing = editingInvite !== null;

  return (
    <div className="grid gap-4 xl:grid-cols-[380px_1fr]">
      <Card className="rounded-xl bg-card border border-border/60 shadow-none">
        <CardHeader>
          <CardTitle className="text-[15px] font-medium">
            {isEditing ? t('edit_invite_title') : t('invite_title')}
          </CardTitle>
          <CardDescription>
            {isEditing ? t('edit_invite_description') : t('invite_description')}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>{t('trainer_label')}</Label>
            {isEditing ? (
              <div className="rounded-md border border-border/60 bg-secondary/30 px-3 py-2 text-sm">
                <div className="font-normal">{editingInvite?.trainer_name}</div>
                <div className="text-muted-foreground text-xs">{editingInvite?.trainer_email}</div>
              </div>
            ) : (
              <>
                <div className="relative">
                  {trainerLoading ? (
                    <Loader2 className="text-muted-foreground absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin" />
                  ) : (
                    <Search className="text-muted-foreground absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" />
                  )}
                  <Input
                    value={trainerSearch}
                    onChange={(event) => handleTrainerSearch(event.target.value)}
                    placeholder={t('trainer_search_placeholder')}
                    className="pl-9"
                  />
                </div>
                <Select value={selectedTrainerId} onValueChange={setSelectedTrainerId}>
                  <SelectTrigger>
                    <SelectValue placeholder={t('trainer_select_placeholder')} />
                  </SelectTrigger>
                  <SelectContent>
                    {trainers.map((trainer) => (
                      <SelectItem key={trainer.id} value={trainer.id}>
                        {trainer.first_name} {trainer.last_name} - {trainer.email}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-muted-foreground text-xs">{t('trainer_search_hint')}</p>
                {selectedTrainer && (
                  <p className="text-muted-foreground text-xs">
                    {t('selected_trainer', {
                      name: `${selectedTrainer.first_name} ${selectedTrainer.last_name}`,
                    })}
                  </p>
                )}
              </>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="commission-percentage">{t('commission_label')}</Label>
            <Input
              id="commission-percentage"
              type="number"
              min="0"
              max="20"
              step="0.01"
              value={commissionPercentage}
              onChange={(event) => setCommissionPercentage(event.target.value)}
            />
            <p className="text-muted-foreground text-xs">{t('commission_help')}</p>
          </div>

          <div className="space-y-2">
            <Label>{t('contract_label')}</Label>
            <Textarea
              value={contractTerms}
              onChange={(event) => setContractTerms(event.target.value)}
              rows={12}
              className="resize-y text-sm"
            />
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}

          <div className="flex gap-2">
            {isEditing && (
              <Button
                type="button"
                variant="outline"
                onClick={resetForm}
                disabled={saving}
                className="rounded-full"
              >
                <X className="mr-2 h-4 w-4" />
                {t('exit_edit')}
              </Button>
            )}
            <Button onClick={handleInvite} disabled={saving} className="w-full rounded-full">
              {saving ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Send className="mr-2 h-4 w-4" />
              )}
              {isEditing ? t('save_edit') : t('send_invite')}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-xl bg-card border border-border/60 shadow-none">
        <CardHeader className="gap-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <CardTitle className="text-[15px] font-medium">{t('list_title')}</CardTitle>
              <CardDescription>{t('list_description')}</CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              <Input
                value={inviteSearch}
                onChange={(event) => {
                  setInvitePage(1);
                  setInviteSearch(event.target.value);
                }}
                placeholder={t('invite_search_placeholder')}
                className="w-full sm:w-64"
              />
              <Select
                value={inviteStatus}
                onValueChange={(value) => {
                  setInvitePage(1);
                  setInviteStatus(value);
                }}
              >
                <SelectTrigger className="w-36">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t('status_all')}</SelectItem>
                  <SelectItem value="pending">{t('status_pending')}</SelectItem>
                  <SelectItem value="active">{t('status_active')}</SelectItem>
                  <SelectItem value="rejected">{t('status_rejected')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table
            containerClassName="overflow-auto scrollbar-thin"
            style={{ maxHeight: tableMaxHeight, minHeight: '200px' }}
          >
            <TableHeader className="sticky top-0 z-20 bg-secondary border-b border-border">
              <TableRow>
                <TableHead>{t('trainer_column')}</TableHead>
                <TableHead>{t('status_column')}</TableHead>
                <TableHead>{t('commission_column')}</TableHead>
                <TableHead>{t('referral_code_column')}</TableHead>
                <TableHead>{t('invited_column')}</TableHead>
                <TableHead>{t('accepted_column')}</TableHead>
                <TableHead className="text-right">{t('actions_column')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invitesLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
                    {t('loading')}
                  </TableCell>
                </TableRow>
              ) : invites.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
                    {t('empty')}
                  </TableCell>
                </TableRow>
              ) : (
                invites.map((invite) => (
                  <TableRow key={invite.id}>
                    <TableCell>
                      <div className="font-normal">{invite.trainer_name}</div>
                      <div className="text-muted-foreground text-xs">{invite.trainer_email}</div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={
                          invite.status === 'active'
                            ? 'border-success/30 bg-success/10 text-success'
                            : invite.status === 'rejected'
                              ? 'border-error/30 bg-error/10 text-error'
                              : 'border-warning/30 bg-warning/10 text-warning'
                        }
                      >
                        {invite.status === 'active'
                          ? t('status_active')
                          : invite.status === 'rejected'
                            ? t('status_rejected')
                            : t('status_pending')}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm tabular-nums">
                      {formatPercentage(invite.commission_percentage)}
                    </TableCell>
                    <TableCell className="font-mono text-sm">
                      {invite.referral_code || '-'}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {formatShortDate(invite.invited_at)}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {formatShortDate(invite.contract_accepted_at)}
                    </TableCell>
                    <TableCell className="text-right">
                      {invite.status === 'pending' ? (
                        <div className="flex justify-end gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-8 px-2"
                            onClick={() => handleStartEdit(invite)}
                            aria-label={t('edit_action')}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span className="sr-only">{t('edit_action')}</span>
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-8 px-2 text-destructive hover:text-destructive"
                            onClick={() => {
                              setCancelError(null);
                              setCancelTarget(invite);
                            }}
                            aria-label={t('cancel_action')}
                          >
                            <X className="h-3.5 w-3.5" />
                            <span className="sr-only">{t('cancel_action')}</span>
                          </Button>
                        </div>
                      ) : (
                        <span className="text-muted-foreground text-sm">{t('no_actions')}</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          <PaginationControls
            page={invitePage}
            totalPages={inviteTotalPages}
            onPageChange={setInvitePage}
          />
        </CardContent>
      </Card>

      <Dialog
        open={!!cancelTarget}
        onOpenChange={(open) => {
          if (!open) {
            setCancelTarget(null);
            setCancelError(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('cancel_invite_title')}</DialogTitle>
            <DialogDescription>
              {t('cancel_invite_description', {
                name: cancelTarget?.trainer_name ?? '',
              })}
            </DialogDescription>
          </DialogHeader>
          {cancelError && <p className="text-sm text-destructive">{cancelError}</p>}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className="rounded-full"
              onClick={() => setCancelTarget(null)}
              disabled={canceling}
            >
              {t('cancel_invite_dismiss')}
            </Button>
            <Button
              type="button"
              variant="destructive"
              className="rounded-full"
              onClick={handleConfirmCancel}
              disabled={canceling}
            >
              {canceling && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {t('cancel_invite_confirm')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
