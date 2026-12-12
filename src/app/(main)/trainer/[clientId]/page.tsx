'use client';

import { StatusBadge } from '@/components/ui/status-badge';
import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import {
  getContractsPaginated,
  getRoutines,
  assignRoutine,
  deleteRoutine,
  createChat,
  getClientProgramAssignments,
  cancelProgramAssignment,
  cancelContract,
} from '@/lib/services';
import type { ProgramAssignment } from '@/models/program';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ChangeEndDateDialog } from '@/app/(main)/contract/change-end-date-dialog';
import type { ContractRenewal } from '@/app/(main)/contract/contract-columns';
import { isOngoingContract } from '@/lib/contract-duration';
import {
  Loader2,
  ArrowLeft,
  Plus,
  Calendar,
  Ruler,
  Weight,
  MessageSquare,
  FileText,
  ChevronDown,
  CalendarClock,
  Ban,
  RefreshCw,
} from 'lucide-react';
import Image from 'next/image';
import { toast } from 'sonner';
import { getToastErrorMessage } from '@/lib/errorHandler';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';
import { Routine } from '@/models/routine';
import { ConfirmDialog } from '@/components/app-confirm-dialog';
import { formatDate, calculateAge } from '@/lib/date-utils';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ClientWorkoutsTab } from './_components/client-workouts-tab';
import { ClientOverviewTab } from './_components/client-overview-tab';
import { RoutineDetailCard } from '@/components/routine/RoutineDetailCard';
import { AssignProgramDialog } from '@/components/assign-program-dialog';
import { ClientProgramTab } from './_components/client-program-tab';

type Client = {
  id: string;
  first_name: string;
  last_name: string;
  sex: string;
  weight_in_grams: number;
  height_in_millimeters: number;
  date_of_birth: string;
  assets: any[];
};

type Contract = {
  id: string;
  client_id: string;
  trainer_id: string;
  start_date: string;
  /** DD-MM-YYYY, or '' for an ongoing contract. */
  end_date: string;
  is_ongoing?: boolean;
  contract_status: string;
  /** Set when a renewal is waiting for an answer ('pending') or for its start ('scheduled'). */
  renewal?: ContractRenewal | null;
  client?: Client;
};

export default function ClientDetailPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const locale = useLocale();
  const t = useTranslations('ClientDetail');
  const tShared = useTranslations();

  const clientId = params.clientId as string;
  const activeTab = searchParams.get('tab') || 'overview';

  const handleTabChange = useCallback(
    (value: string) => {
      const newParams = new URLSearchParams(searchParams.toString());
      newParams.set('tab', value);
      router.replace(`/trainer/${clientId}?${newParams.toString()}`, { scroll: false });
    },
    [searchParams, router, clientId],
  );

  const [isLoading, setIsLoading] = useState(true);
  const [client, setClient] = useState<Client | null>(null);
  const [contract, setContract] = useState<Contract | null>(null);
  const [assignedRoutines, setAssignedRoutines] = useState<Routine[]>([]);
  const [messagingClient, setMessagingClient] = useState(false);
  const [editingEndDate, setEditingEndDate] = useState(false);

  const handleMessage = async () => {
    setMessagingClient(true);
    try {
      const res = await createChat(locale, clientId);
      router.push(`/chat/${res.data.chat_id}`);
    } catch {
      toast.error(tShared('error'));
    } finally {
      setMessagingClient(false);
    }
  };

  // Assign program dialog state
  const [programDialogOpen, setProgramDialogOpen] = useState(false);

  // Program assignments for this client
  interface AssignmentRecord {
    assignment: ProgramAssignment;
    programTitle: string;
    durationWeeks: number;
  }
  const [clientAssignments, setClientAssignments] = useState<AssignmentRecord[] | null>(null);

  const handleCancelAssignment = (assignmentId: string, programTitle: string) => {
    setConfirmDialog({
      open: true,
      title: t('cancel_program_title'),
      description: t('cancel_program_description', { name: programTitle }),
      onConfirm: async () => {
        try {
          await cancelProgramAssignment(assignmentId, locale);
          toast.success(t('cancel_program_success'));
          await loadClientAssignments();
        } catch (error) {
          toast.error(getToastErrorMessage(error));
        }
      },
    });
  };

  const loadClientAssignments = useCallback(async () => {
    try {
      const pageSize = 50;
      let page = 1;
      let allItems: ProgramAssignment[] = [];
      while (true) {
        const res = await getClientProgramAssignments(clientId, locale, page, pageSize);
        allItems = allItems.concat(res.items ?? []);
        if (page >= res.total_pages || (res.items ?? []).length === 0) break;
        page += 1;
      }
      // The list carries each program's title and duration, so no
      // per-assignment program fetch is needed.
      setClientAssignments(
        allItems.map((a) => ({
          assignment: a,
          programTitle: a.program_title || '—',
          durationWeeks: a.program_duration_weeks ?? 0,
        })),
      );
    } catch {
      setClientAssignments([]);
    }
  }, [clientId, locale]);

  // Assign routine dialog state
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [availableRoutines, setAvailableRoutines] = useState<Routine[]>([]);
  const [routinesLoading, setRoutinesLoading] = useState(false);
  const [routineSearch, setRoutineSearch] = useState('');
  const [isAssigning, setIsAssigning] = useState(false);
  const [routinePage, setRoutinePage] = useState(1);
  const [routinePageSize] = useState(10);
  const [routineTotalPages, setRoutineTotalPages] = useState(1);
  const [routineTotalItems, setRoutineTotalItems] = useState(0);
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    title: string;
    description: string;
    onConfirm: () => void;
  }>({
    open: false,
    title: '',
    description: '',
    onConfirm: () => {},
  });

  const reloadContract = async () => {
    try {
      const response = await getContractsPaginated(locale, 1, 10, undefined, 'active', clientId);
      const updated = (response.data.items || []).find((c: Contract) => c.client_id === clientId);
      if (updated) setContract(updated);
    } catch (error) {
      toast.error(getToastErrorMessage(error));
    }
  };

  // Ends the collaboration right away; the client leaves the trainer's list.
  const handleEndCollaboration = () => {
    if (!contract || !client) return;
    const name = `${client.first_name} ${client.last_name}`;
    setConfirmDialog({
      open: true,
      title: t('confirm_end_title'),
      description:
        contract.renewal?.contract_status?.toLowerCase() === 'scheduled'
          ? t('confirm_end_with_renewal_description', { name })
          : t('confirm_end_description', { name }),
      onConfirm: async () => {
        try {
          await cancelContract(contract.id, locale);
          toast.success(t('collaboration_ended'));
          router.push('/trainer');
        } catch (error) {
          toast.error(getToastErrorMessage(error));
        }
      },
    });
  };

  // Fetch client info and contract
  useEffect(() => {
    const fetchAssignedRoutines = async () => {
      try {
        const response = await getRoutines(locale, 1, 50, undefined, undefined, clientId);
        setAssignedRoutines(response.data.items || []);
      } catch (error) {
        toast.error(getToastErrorMessage(error));
        setAssignedRoutines([]);
      }
    };

    const fetchClientData = async () => {
      try {
        setIsLoading(true);

        // Fetch contracts filtered by client_id (falls back to find if backend doesn't support the param)
        const response = await getContractsPaginated(locale, 1, 10, undefined, 'active', clientId);
        const clientContract = (response.data.items || []).find(
          (c: Contract) => c.client_id === clientId,
        );

        if (!clientContract || !clientContract.client) {
          toast.error(t('client_not_found'));
          router.push('/trainer');
          return;
        }

        setClient(clientContract.client);
        setContract(clientContract);

        // Fetch assigned routines for this client
        await fetchAssignedRoutines();
      } catch (error) {
        toast.error(getToastErrorMessage(error));
        router.push('/trainer');
      } finally {
        setIsLoading(false);
      }
    };

    fetchClientData();
    loadClientAssignments();
  }, [clientId, locale, router, t, loadClientAssignments]);

  // Separate function to refresh assigned routines (used after assigning)
  const refreshAssignedRoutines = async () => {
    try {
      const response = await getRoutines(locale, 1, 50, undefined, undefined, clientId);
      setAssignedRoutines(response.data.items || []);
    } catch (error) {
      console.error('Failed to refresh assigned routines:', error);
    }
  };

  const fetchAvailableRoutines = async (page: number, search?: string) => {
    setRoutinesLoading(true);

    try {
      const response = await getRoutines(locale, page, routinePageSize, search, false);

      setAvailableRoutines(response.data.items || []);
      setRoutineTotalPages(response.data.total_pages);
      setRoutineTotalItems(response.data.total_items);
    } catch (error) {
      toast.error(getToastErrorMessage(error));
      setAvailableRoutines([]);
    } finally {
      setRoutinesLoading(false);
    }
  };

  const handleOpenAssignDialog = async () => {
    setRoutinePage(1);
    setRoutineSearch('');
    setIsDialogOpen(true);
    // Fetch will be triggered by the useEffect below
  };

  // Fetch routines when dialog is open and page/search changes
  useEffect(() => {
    if (isDialogOpen) {
      const timer = setTimeout(
        () => {
          fetchAvailableRoutines(routinePage, routineSearch || undefined);
        },
        routineSearch ? 300 : 0,
      ); // Debounce search, immediate for page changes

      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDialogOpen, routinePage, routineSearch]);

  const handleAssignRoutine = async (routineId: string) => {
    setIsAssigning(true);
    try {
      await assignRoutine(routineId, clientId, locale);
      toast.success(t('routine_assigned_successfully'));
      setIsDialogOpen(false);
      setRoutineSearch('');

      // Refresh assigned routines list
      await refreshAssignedRoutines();
    } catch (error) {
      toast.error(getToastErrorMessage(error));
    } finally {
      setIsAssigning(false);
    }
  };

  const handleRemoveRoutine = (routineId: string, routineTitle: string) => {
    setConfirmDialog({
      open: true,
      title: t('confirm_remove_routine_title'),
      description: t('confirm_remove_routine_description', { routineName: routineTitle }),
      onConfirm: async () => {
        try {
          await deleteRoutine(routineId, locale);
          toast.success(t('routine_removed_successfully'));
          await refreshAssignedRoutines();
        } catch (error) {
          toast.error(getToastErrorMessage(error));
        }
      },
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!client) {
    return null;
  }

  const profileImage = client.assets?.find((a: any) => a.type === 'profile_image')?.url;
  const initials = `${client.first_name?.[0] ?? ''}${client.last_name?.[0] ?? ''}`.toUpperCase();

  return (
    <div className="container mx-auto pt-2 pb-6 px-4 lg:px-6">
      {/* Back button */}
      <Button variant="ghost" size="sm" onClick={() => router.push('/trainer')} className="mb-3">
        <ArrowLeft className="h-4 w-4 mr-2" />
        {t('back_to_clients')}
      </Button>

      {/* Profile header */}
      <div className="rounded-xl border border-border/60 bg-card p-6 mb-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
          {/* Avatar */}
          <div className="relative w-16 h-16 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-xl font-normal overflow-hidden shrink-0">
            {profileImage ? (
              <Image
                src={profileImage}
                alt={`${client.first_name} ${client.last_name}`}
                fill
                sizes="64px"
                className="object-cover"
              />
            ) : (
              initials
            )}
          </div>

          {/* Name + contract badge */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-[20px] font-medium tracking-tight text-foreground">
                {client.first_name} {client.last_name}
              </h1>
              {contract && <StatusBadge status={contract.contract_status} size="sm" />}
            </div>
            {contract && (
              <p className="text-xs text-muted-foreground mt-1">
                <Calendar className="inline h-3 w-3 mr-1" />
                {formatDate(contract.start_date, locale)} —{' '}
                {isOngoingContract(contract)
                  ? t('contract_ongoing')
                  : formatDate(contract.end_date, locale)}
              </p>
            )}
            {contract?.renewal && (
              <p className="text-xs mt-1 flex items-center gap-1 text-muted-foreground">
                <RefreshCw className="h-3 w-3" />
                {contract.renewal.contract_status?.toLowerCase() === 'scheduled' ? (
                  <span className="text-info">
                    {isOngoingContract(contract.renewal)
                      ? t('renewal_scheduled_ongoing')
                      : t('renewal_scheduled', {
                          date: formatDate(contract.renewal.end_date, locale),
                        })}
                  </span>
                ) : (
                  t('renewal_pending')
                )}
              </p>
            )}
          </div>

          {/* Actions + quick stats */}
          <div className="flex flex-col items-end gap-3">
            <div className="flex items-center gap-2">
              {contract && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button size="sm" variant="outline" className="gap-1.5">
                      <FileText className="h-3.5 w-3.5" />
                      {t('contract_menu')}
                      <ChevronDown className="h-3.5 w-3.5" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {/* The backend refuses a new end date while a renewal is pending or scheduled. */}
                    {!contract.renewal && (
                      <DropdownMenuItem className="gap-2" onSelect={() => setEditingEndDate(true)}>
                        <CalendarClock className="h-4 w-4" />
                        {t('change_end_date')}
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem
                      onSelect={handleEndCollaboration}
                      className="gap-2 text-destructive focus:text-destructive"
                    >
                      <Ban className="h-4 w-4" />
                      {t('end_collaboration')}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
              <Button
                size="sm"
                variant="outline"
                onClick={handleMessage}
                disabled={messagingClient}
                className="gap-1.5"
              >
                {messagingClient ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <MessageSquare className="h-3.5 w-3.5" />
                )}
                {tShared('Chat.title')}
              </Button>
            </div>
            <div className="flex flex-wrap gap-2 sm:gap-3">
              <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <span className="font-normal text-foreground tabular-nums">
                  {calculateAge(client.date_of_birth)}
                </span>
                {t('years')}
              </div>
              {client.weight_in_grams > 0 && (
                <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <Weight className="h-3.5 w-3.5" />
                  <span className="font-normal text-foreground tabular-nums">
                    {(client.weight_in_grams / 1000).toFixed(1)}
                  </span>
                  kg
                </div>
              )}
              {client.height_in_millimeters > 0 && (
                <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <Ruler className="h-3.5 w-3.5" />
                  <span className="font-normal text-foreground tabular-nums">
                    {(client.height_in_millimeters / 10).toFixed(0)}
                  </span>
                  cm
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Full-width tabs */}
      <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
        <TabsList className="mb-4">
          <TabsTrigger value="overview">{t('tab_overview')}</TabsTrigger>
          <TabsTrigger value="routines">{t('tab_routines')}</TabsTrigger>
          <TabsTrigger value="workouts">{t('tab_workouts')}</TabsTrigger>
          <TabsTrigger value="program">{t('tab_program')}</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <ClientOverviewTab key={locale} clientId={clientId} locale={locale} />
        </TabsContent>

        <TabsContent value="routines">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>{t('assigned_routines')}</CardTitle>
                  <CardDescription>{t('assigned_routines_description')}</CardDescription>
                </div>
                <Button size="sm" className="rounded-full" onClick={handleOpenAssignDialog}>
                  <Plus className="h-4 w-4 mr-2" />
                  {t('assign_routine')}
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {assignedRoutines.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <p>{t('no_routines_assigned')}</p>
                  <Button
                    variant="outline"
                    className="mt-4 rounded-full"
                    onClick={handleOpenAssignDialog}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    {t('assign_first_routine')}
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {assignedRoutines.map((routine) => (
                    <RoutineDetailCard
                      key={routine.id}
                      routine={routine}
                      editHref={`/routines/${routine.id}/edit`}
                      onDelete={() => handleRemoveRoutine(routine.id, routine.title)}
                    />
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="workouts">
          <ClientWorkoutsTab key={locale} clientId={clientId} locale={locale} />
        </TabsContent>

        <TabsContent value="program">
          <ClientProgramTab
            key={locale}
            clientId={clientId}
            clientFirstName={client?.first_name ?? ''}
            locale={locale}
            assignments={clientAssignments ? clientAssignments.map((r) => r.assignment) : null}
            onAssign={() => setProgramDialogOpen(true)}
            onCancel={handleCancelAssignment}
            onChanged={loadClientAssignments}
          />
        </TabsContent>
      </Tabs>

      {/* Assign Program Dialog */}
      <AssignProgramDialog
        open={programDialogOpen}
        onOpenChange={setProgramDialogOpen}
        clientId={clientId}
        clientName={client ? `${client.first_name} ${client.last_name}` : undefined}
        onSuccess={() => {
          setProgramDialogOpen(false);
          loadClientAssignments();
        }}
      />

      {/* Assign Routine Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t('assign_routine_title')}</DialogTitle>
            <DialogDescription>{t('assign_routine_description')}</DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Search routines */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={t('search_routines')}
                value={routineSearch}
                onChange={(e) => setRoutineSearch(e.target.value)}
                className="pl-9"
              />
            </div>

            {/* Routines list */}
            {routinesLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : availableRoutines.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                {routineSearch ? t('no_routines_found') : t('no_routines_available')}
              </div>
            ) : (
              <>
                <div className="h-[400px] pr-4 overflow-y-auto">
                  <div className="space-y-2">
                    {availableRoutines.map((routine) => (
                      <div
                        key={routine.id}
                        className="flex items-center justify-between p-4 border rounded-lg hover:bg-accent cursor-pointer"
                        onClick={() => {
                          if (!isAssigning) handleAssignRoutine(routine.id);
                        }}
                      >
                        <div className="flex-1">
                          <h3 className="font-light">{routine.title}</h3>
                          <p className="text-sm text-muted-foreground tabular-nums">
                            {t('exercisesCount', { count: routine.exercises?.length || 0 })}
                          </p>
                        </div>
                        <Button
                          size="sm"
                          onClick={(e: React.MouseEvent) => {
                            e.stopPropagation();
                            handleAssignRoutine(routine.id);
                          }}
                          disabled={isAssigning}
                        >
                          {isAssigning ? <Loader2 className="h-4 w-4 animate-spin" /> : t('assign')}
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Pagination controls */}
                {routineTotalPages > 1 && (
                  <div className="flex items-center justify-between pt-4 border-t">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setRoutinePage((prev) => Math.max(1, prev - 1))}
                      disabled={routinePage === 1}
                    >
                      {tShared('Previous')}
                    </Button>
                    <div className="text-sm text-muted-foreground tabular-nums">
                      {t('showing')} {(routinePage - 1) * routinePageSize + 1}-
                      {Math.min(routinePage * routinePageSize, routineTotalItems)} {t('of')}{' '}
                      {routineTotalItems}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setRoutinePage((prev) => Math.min(routineTotalPages, prev + 1))
                      }
                      disabled={routinePage === routineTotalPages}
                    >
                      {tShared('Next')}
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Confirm Dialog for removing routine */}
      <ChangeEndDateDialog
        contract={editingEndDate ? contract : null}
        personName={client ? `${client.first_name} ${client.last_name}` : undefined}
        onOpenChange={(open) => {
          if (!open) setEditingEndDate(false);
        }}
        onChanged={reloadContract}
      />

      <ConfirmDialog
        open={confirmDialog.open}
        onOpenChangeAction={(open) => setConfirmDialog((prev) => ({ ...prev, open }))}
        onConfirmAction={confirmDialog.onConfirm}
        title={confirmDialog.title}
        description={confirmDialog.description}
        confirmText={tShared('Confirm')}
        cancelText={tShared('Cancel')}
        variant="destructive"
      />
    </div>
  );
}
