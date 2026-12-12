'use client';

import { useEffect, useState, useCallback } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { motion } from 'framer-motion';
import {
  Users,
  Loader2,
  UserCircle,
  MessageCircle,
  MapPin,
  BadgeCheck,
  ExternalLink,
  Star,
  Info,
} from 'lucide-react';
import { toast } from 'sonner';
import { getTrainers, createContract, createChat } from '@/lib/services';
import { ContractDurationPicker } from '@/components/contract-duration-picker';
import { type ContractDuration, durationEndIso, todayIso } from '@/lib/contract-duration';
import { inputDateToApiDate } from '@/lib/date-utils';
import { useProfile } from '@/context/profile-context';
import { getPageNumbers } from '@/lib/pagination';
import { localePrefix } from '@/lib/locale-path';
import { formatPrice } from '@/lib/format-price';
import { CoverFallback } from '@/components/cover-fallback';
import { Trainer } from '@/models/trainer';
import { SearchInput } from '@/components/search-input';
import { PageHeader } from '@/components/page-header';
import { containerVariants, itemVariants } from '@/lib/animations';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
  PaginationEllipsis,
} from '@/components/ui/pagination';

function getProfileImage(trainer: Trainer): string | null {
  const asset = trainer.assets?.find((a) => a.type === 'profile_image');
  return asset?.url ?? null;
}

function getCoverImage(trainer: Trainer): string | null {
  const asset = trainer.assets?.find((a) => a.type === 'cover_image');
  return asset?.url ?? null;
}

function getInitials(firstName: string, lastName: string): string {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
}

function calculateAge(dateOfBirth: string): number {
  const today = new Date();
  let birth: Date;
  const ddmmyyyy = dateOfBirth.match(/^(\d{2})-(\d{2})-(\d{4})$/);
  if (ddmmyyyy) {
    const [, day, month, year] = ddmmyyyy;
    birth = new Date(Number(year), Number(month) - 1, Number(day));
  } else {
    birth = new Date(dateOfBirth);
  }
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age;
}

function TrainerCardSkeleton() {
  return (
    <div className="rounded-lg bg-card border border-border overflow-hidden shadow-subtle">
      <div className="h-32 bg-gradient-to-br from-primary/10 to-primary/5" />
      <div className="px-5 pb-5 -mt-10">
        <Skeleton className="w-20 h-20 rounded-full mx-auto mb-3" />
        <Skeleton className="h-5 w-32 mx-auto mb-2" />
        <Skeleton className="h-4 w-20 mx-auto mb-4" />
        <Skeleton className="h-10 w-full rounded-xl" />
      </div>
    </div>
  );
}

export default function TrainersPage() {
  const locale = useLocale();
  const t = useTranslations('Trainers');
  const tShared = useTranslations();
  const router = useRouter();
  const { accountType } = useProfile();
  const [data, setData] = useState<Trainer[]>([]);
  const [creatingChatId, setCreatingChatId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(12);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [selectedTrainer, setSelectedTrainer] = useState<Trainer | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [duration, setDuration] = useState<ContractDuration>('ongoing');
  const [customEndDate, setCustomEndDate] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setPage(1);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await getTrainers(locale, page, pageSize, debouncedSearch || undefined);
      setData(response.data.items || []);
      setTotalPages(response.data.total_pages || 1);
      setTotalItems(response.data.total_items || 0);
    } catch (err) {
      console.error('Failed to fetch trainers', err);
      setData([]);
    } finally {
      setIsLoading(false);
    }
  }, [locale, page, pageSize, debouncedSearch]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleChooseTrainer = (trainer: Trainer) => {
    setSelectedTrainer(trainer);
    setDuration('ongoing');
    setCustomEndDate('');
    setIsDialogOpen(true);
  };

  const handleStartChat = async (trainer: Trainer) => {
    setCreatingChatId(trainer.id);
    try {
      // createChat is idempotent: returns the existing chat if one already exists
      const res = await createChat(locale, trainer.id);
      router.push(`/chat/${res.data.chat_id}`);
    } catch {
      toast.error(t('failed_to_start_chat'));
      setCreatingChatId(null);
    }
  };

  const handleCreateContract = async () => {
    if (!selectedTrainer) return;

    const today = todayIso();
    const endDate = durationEndIso(duration, today, customEndDate);
    if (duration === 'custom' && !customEndDate) {
      toast.error(t('end_date_required'));
      return;
    }
    if (endDate && endDate < today) {
      toast.error(t('end_date_after_start'));
      return;
    }

    try {
      setIsSubmitting(true);
      // The contract starts today; no end date makes it ongoing.
      await createContract(
        endDate
          ? { trainer_id: selectedTrainer.id, end_date: inputDateToApiDate(endDate) }
          : { trainer_id: selectedTrainer.id },
        locale,
      );
      toast.success(t('contract_created_successfully'));
      setIsDialogOpen(false);
      router.push('/contract');
    } catch (err) {
      const code = (err as { response?: { data?: { code?: string } } })?.response?.data?.code;
      if (code === 'BIZ_CONTRACT_ALREADY_EXISTS') {
        toast.warning(t('contract_already_exists'));
      } else {
        toast.error(t('failed_to_create_contract'));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-full bg-background">
        <div className="relative z-10 container mx-auto py-12 px-4 lg:px-6">
          <div className="mb-4">
            <Skeleton className="h-10 w-64 mb-3" />
            <Skeleton className="h-6 w-96" />
          </div>
          <Skeleton className="h-11 w-full max-w-md mb-6" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <TrainerCardSkeleton key={i} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-background">
      {/* Background Decoration */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute bottom-40 -left-20 w-40 h-40 bg-primary/5 rounded-full blur-2xl" />
      </div>

      <motion.div
        className="relative z-10 container mx-auto py-12 px-4 lg:px-6"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {/* Header Section */}
        <PageHeader
          icon={Users}
          title={t('title')}
          description={t('description')}
          stats={[{ value: totalItems, label: t('total_trainers') }]}
        />

        {/* Search Bar */}
        <motion.div variants={itemVariants} className="mb-6">
          <SearchInput
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder={t('search_trainers')}
            className="max-w-xs"
          />
        </motion.div>

        {/* Trainer Cards Grid */}
        {data.length === 0 ? (
          <motion.div variants={itemVariants}>
            <div className="rounded-lg bg-card border border-border shadow-subtle p-12 text-center">
              <div className="flex justify-center mb-4">
                <div className="p-4 rounded-full bg-muted">
                  <UserCircle className="w-10 h-10 text-muted-foreground" />
                </div>
              </div>
              <h3 className="text-lg font-light text-foreground mb-2">
                {searchQuery ? t('no_trainers_found') : t('no_trainers')}
              </h3>
              <p className="text-sm text-muted-foreground max-w-md mx-auto">
                {searchQuery ? t('no_trainers_found_description') : t('no_trainers_description')}
              </p>
            </div>
          </motion.div>
        ) : (
          <motion.div
            variants={itemVariants}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {data.map((trainer) => {
              const profileImage = getProfileImage(trainer);
              const coverImage = getCoverImage(trainer);
              const initials = getInitials(trainer.first_name, trainer.last_name);
              const age = calculateAge(trainer.date_of_birth);
              const memberSince = new Date(trainer.created_at).getFullYear();

              // Gender is only shown when it's a meaningful value — "Other"/unset isn't useful
              // for choosing a trainer and reads as noise under the name.
              const showGender = trainer.sex === 'male' || trainer.sex === 'female';
              const genderLabel = showGender ? t(trainer.sex === 'male' ? 'Male' : 'Female') : '';

              const portfolio = trainer.portfolio_preview;
              const portfolioHref = portfolio
                ? `${localePrefix(locale)}/trainers/${portfolio.slug}`
                : null;
              const portfolioLocation = portfolio
                ? [portfolio.location_city, portfolio.location_country]
                    .filter((part) => part && part.trim())
                    .join(', ')
                : '';
              const expYears = portfolio?.years_of_experience ?? 0;
              const currency = portfolio?.price_currency || 'EUR';
              const portfolioPrice =
                portfolio && portfolio.price_per_session && portfolio.price_per_session > 0
                  ? formatPrice(portfolio.price_per_session, currency, locale)
                  : null;
              const monthlyPrice =
                portfolio && portfolio.price_per_month && portfolio.price_per_month > 0
                  ? formatPrice(portfolio.price_per_month, currency, locale)
                  : null;
              const tags = portfolio?.tags?.slice(0, 3) ?? [];
              const extraTagCount = (portfolio?.tags?.length ?? 0) - tags.length;

              return (
                <motion.div
                  key={trainer.id}
                  whileHover={{ y: -3, transition: { duration: 0.2 } }}
                  className="group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card shadow-subtle transition-all duration-200 hover:border-primary/30 hover:shadow-card"
                >
                  {/* Cover photo — leads the card, with a soft scrim handoff to the avatar */}
                  <div className="relative h-28 bg-gradient-to-br from-primary/30 via-primary/10 to-teal-accent/10">
                    {coverImage ? (
                      <Image
                        src={coverImage}
                        alt=""
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="object-cover"
                      />
                    ) : (
                      <CoverFallback />
                    )}
                    {/* Scrim: fade the cover down into the card surface for a clean handoff to the avatar */}
                    <div className="absolute inset-0 bg-gradient-to-t from-card via-card/30 to-transparent" />

                    {/* Featured — premium signal */}
                    {portfolio?.is_featured && (
                      <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-card/90 px-2.5 py-1 text-[11px] font-medium text-warning shadow-subtle ring-1 ring-border backdrop-blur">
                        <Star className="h-3 w-3 fill-warning" />
                        {t('featured')}
                      </span>
                    )}
                  </div>

                  {/* Identity — avatar and name inline, left-aligned (z-10 keeps the avatar above the cover) */}
                  <div className="relative z-10 -mt-9 flex items-end gap-3 px-5">
                    {profileImage ? (
                      <Image
                        src={profileImage}
                        alt={`${trainer.first_name} ${trainer.last_name}`}
                        width={64}
                        height={64}
                        className="h-16 w-16 shrink-0 rounded-full border-2 border-card bg-card object-cover shadow-card"
                      />
                    ) : (
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-2 border-card bg-primary shadow-card">
                        <span className="text-xl font-normal text-primary-foreground">
                          {initials}
                        </span>
                      </div>
                    )}
                    <div className="min-w-0 pb-1">
                      <h3 className="flex items-center gap-1 text-lg font-normal leading-tight tracking-tight text-foreground">
                        <span className="truncate">
                          {trainer.first_name} {trainer.last_name}
                        </span>
                        {portfolio?.is_verified && (
                          <BadgeCheck
                            className="h-4 w-4 shrink-0 text-primary"
                            aria-label={t('verified')}
                          />
                        )}
                      </h3>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {showGender && (
                          <>
                            {genderLabel}
                            <span className="mx-1 text-border" aria-hidden>
                              ·
                            </span>
                          </>
                        )}
                        <span className="tabular-nums">{age}</span> {t('years_old')}
                      </p>
                    </div>
                  </div>

                  {/* Content */}
                  <div className="flex flex-1 flex-col px-5 pb-5 pt-3">
                    {/* Headline — the portfolio hook */}
                    {portfolio?.headline && (
                      <p className="text-sm leading-relaxed text-foreground/80 line-clamp-2">
                        {portfolio.headline}
                      </p>
                    )}

                    {/* Meta — location · experience · member since */}
                    <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                      {portfolioLocation && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3 shrink-0" />
                          {portfolioLocation}
                        </span>
                      )}
                      {portfolioLocation && (
                        <span className="text-border" aria-hidden>
                          ·
                        </span>
                      )}
                      {expYears > 0 && (
                        <>
                          <span>{t('years_experience', { count: expYears })}</span>
                          <span className="text-border" aria-hidden>
                            ·
                          </span>
                        </>
                      )}
                      <span>
                        {t('member_since')} <span className="tabular-nums">{memberSince}</span>
                      </span>
                    </div>

                    {/* Specialties */}
                    {tags.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {tags.map((tag) => (
                          <span
                            key={tag.id}
                            className="inline-flex items-center rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground ring-1 ring-inset ring-border"
                          >
                            {tag.name}
                          </span>
                        ))}
                        {extraTagCount > 0 && (
                          <span className="inline-flex items-center rounded-full px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                            +{extraTagCount}
                          </span>
                        )}
                      </div>
                    )}

                    {/* Price + availability — structured row */}
                    {(portfolioPrice || portfolio?.accepting_clients) && (
                      <div className="mt-3 flex items-center justify-between gap-2 rounded-lg bg-secondary/60 px-3 py-2">
                        {portfolioPrice ? (
                          <span className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0">
                            <span className="flex items-baseline gap-1">
                              <span className="text-base font-semibold tabular-nums text-foreground">
                                {portfolioPrice}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                {t('per_session')}
                              </span>
                            </span>
                            {monthlyPrice && (
                              <span className="text-[11px] text-muted-foreground">
                                · {monthlyPrice} {t('per_month')}
                              </span>
                            )}
                          </span>
                        ) : (
                          <span />
                        )}
                        {portfolio?.accepting_clients && (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-accent">
                            <span className="relative flex h-1.5 w-1.5">
                              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-teal-accent opacity-75" />
                              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-teal-accent" />
                            </span>
                            {t('accepting_clients')}
                          </span>
                        )}
                      </div>
                    )}

                    {/* Actions — primary CTA leads; matching labeled secondary buttons below */}
                    <div className="mt-auto flex flex-col gap-2 pt-4">
                      <Button
                        size="sm"
                        onClick={() => handleChooseTrainer(trainer)}
                        className="w-full"
                      >
                        {t('choose_trainer')}
                      </Button>
                      {(accountType === 'athlete' || portfolioHref) && (
                        <div className="flex gap-2">
                          {accountType === 'athlete' && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleStartChat(trainer)}
                              disabled={creatingChatId === trainer.id}
                              className="flex-1"
                            >
                              {creatingChatId === trainer.id ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <MessageCircle className="h-4 w-4" />
                              )}
                              {t('message')}
                            </Button>
                          )}
                          {portfolioHref && (
                            <Button asChild size="sm" variant="outline" className="flex-1">
                              <a href={portfolioHref} target="_blank" rel="noopener noreferrer">
                                <ExternalLink className="h-4 w-4" />
                                {t('view_portfolio')}
                              </a>
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        )}

        {/* Pagination Section */}
        {(totalPages > 1 || (!isLoading && totalItems > 0)) && (
          <motion.div variants={itemVariants} className="mt-3">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-2.5 rounded-lg bg-card border border-border shadow-subtle">
              {/* Results count */}
              {!isLoading && totalItems > 0 && (
                <div className="text-sm text-muted-foreground whitespace-nowrap">
                  {t('showing')}{' '}
                  <span className="font-normal text-foreground tabular-nums">
                    {(page - 1) * pageSize + 1}-{Math.min(page * pageSize, totalItems)}
                  </span>{' '}
                  {t('of')}{' '}
                  <span className="font-normal text-foreground tabular-nums">{totalItems}</span>{' '}
                  {t('trainers_count')}
                </div>
              )}

              {/* Pagination */}
              {totalPages > 1 && (
                <Pagination>
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationPrevious
                        onClick={() => {
                          if (page > 1) setPage(page - 1);
                        }}
                        disabled={page === 1}
                        className={`rounded-full ${page === 1 ? 'pointer-events-none opacity-50' : 'cursor-pointer hover:bg-muted'}`}
                      >
                        {tShared('Previous')}
                      </PaginationPrevious>
                    </PaginationItem>

                    {getPageNumbers(page, totalPages).map((pageNum, idx) =>
                      pageNum === 'ellipsis' ? (
                        <PaginationItem key={`ellipsis-${idx}`}>
                          <PaginationEllipsis />
                        </PaginationItem>
                      ) : (
                        <PaginationItem key={pageNum}>
                          <PaginationLink
                            onClick={() => setPage(pageNum as number)}
                            isActive={pageNum === page}
                            className={`rounded-full cursor-pointer ${pageNum === page ? 'bg-primary text-primary-foreground hover:bg-primary/90' : 'hover:bg-muted'}`}
                          >
                            {pageNum}
                          </PaginationLink>
                        </PaginationItem>
                      ),
                    )}

                    <PaginationItem>
                      <PaginationNext
                        onClick={() => {
                          if (page < totalPages) setPage(page + 1);
                        }}
                        disabled={page === totalPages}
                        className={`rounded-full ${page === totalPages ? 'pointer-events-none opacity-50' : 'cursor-pointer hover:bg-muted'}`}
                      >
                        {tShared('Next')}
                      </PaginationNext>
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
              )}
            </div>
          </motion.div>
        )}
      </motion.div>

      {/* Create Contract Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t('create_contract')}</DialogTitle>
            <DialogDescription>
              {t('create_contract_description', {
                trainerName: selectedTrainer
                  ? `${selectedTrainer.first_name} ${selectedTrainer.last_name}`
                  : '',
              })}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <ContractDurationPicker
              id="request-trainer-duration"
              value={duration}
              onChange={setDuration}
              customEndDate={customEndDate}
              onCustomEndDateChange={setCustomEndDate}
              startDate={todayIso()}
            />
            {/* Flow explanation — the contract is a request the trainer must accept */}
            <div className="flex items-start gap-2 rounded-lg border border-border bg-secondary/50 p-3 text-xs leading-relaxed text-muted-foreground">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <span>
                {t('create_contract_note', {
                  trainerName: selectedTrainer
                    ? `${selectedTrainer.first_name} ${selectedTrainer.last_name}`
                    : '',
                })}
              </span>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsDialogOpen(false)}
              disabled={isSubmitting}
            >
              {tShared('Cancel')}
            </Button>
            <Button
              onClick={handleCreateContract}
              disabled={isSubmitting}
              className="bg-primary hover:bg-primary/90 text-primary-foreground"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {t('submitting')}
                </>
              ) : (
                t('create_contract')
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
