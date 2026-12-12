'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import type { ControllerRenderProps } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from 'sonner';
import {
  Award,
  CalendarClock,
  Check,
  DollarSign,
  Link2,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Tag,
  User,
  X,
} from 'lucide-react';

import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from '@/components/ui/form';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import {
  getTrainerPortfolio,
  updateTrainerPortfolio,
  getTrainerTags,
  setMyTrainerTags,
  getMySocialLinks,
  addSocialLink,
  updateSocialLink,
  deleteSocialLink,
} from '@/lib/services';
import { getToastErrorMessage, getErrorDetail, getErrorFields } from '@/lib/errorHandler';
import { useProfile } from '@/context/profile-context';
import { PORTFOLIO_LIMITS, type TrainerSocialLink } from '@/models/portfolio';
import type { TrainerProfile } from '@/models/portfolio';
import { SOCIAL_PLATFORMS, getSocialMeta } from '@/lib/social-icons';
import type { TrainerTag, TrainerTagCategory } from '@/models/trainer-tag';
import GalleryCard from './gallery-card';
import { CoverPhotoUpload } from './cover-photo-upload';
import { SectionHeader } from './section-header';
import { ProfilePictureUpload } from './profile-picture-upload';

// ─── Status type (surfaced to parent for sidebar checklist) ──────────────────

export interface PortfolioCompletionStatus {
  headline: string;
  bio: string;
  location: boolean;
  pricing: boolean;
  tagCount: number;
  socialCount: number;
  galleryCount: number;
  published: boolean;
  /** Account profile photo — required to publish. */
  profilePhoto: boolean;
  /** The form has edits that are not saved yet; publishing uses the saved profile. */
  dirty: boolean;
}

// ─── Constants ───────────────────────────────────────────────────────────────

const CURRENCIES = ['EUR', 'USD', 'GBP', 'HRK', 'CHF'] as const;
const SESSION_DURATIONS = [30, 45, 60, 75, 90, 120] as const;

// Mirror the backend limits in trainer_profile.go so errors show inline before saving.
const PHONE_MAX = 20;
const CITY_MAX = 100;
const YEARS_MAX = 80;
const PRICE_MAX = 100_000;
const LIST_MAX_ITEMS = 20;
const LIST_ITEM_MAX = 100;

/** Adds https:// when someone types "coach.hr" instead of a full link. */
function withHttps(value: string): string {
  const trimmed = value.trim();
  if (!trimmed || /^[a-z][a-z0-9+.-]*:/i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

// ─── Validation ──────────────────────────────────────────────────────────────

function makeSchema(t: (key: string) => string) {
  return z.object({
    headline: z.string().max(PORTFOLIO_LIMITS.HEADLINE_MAX, t('headline_max')),
    bio: z.string().max(PORTFOLIO_LIMITS.BIO_MAX, t('bio_max')),
    phone: z.string().max(PHONE_MAX, t('phone_max')),
    location_city: z.string().max(CITY_MAX, t('city_max')),
    location_country: z
      .string()
      .refine((v) => v === '' || /^[A-Z]{2}$/.test(v), { message: t('country_format') }),
    years_of_experience: z.coerce
      .number()
      .int()
      .min(0, t('years_min'))
      .max(YEARS_MAX, t('years_max')),
    certifications: z.array(z.string().min(1).max(LIST_ITEM_MAX)).max(LIST_MAX_ITEMS),
    languages: z.array(z.string().min(1).max(LIST_ITEM_MAX)).max(LIST_MAX_ITEMS),
    website_url: z.string().refine((v) => v === '' || /^https?:\/\/.+/.test(v), {
      message: t('url_invalid'),
    }),
    accepting_clients: z.boolean(),
    price_per_session_units: z.coerce
      .number()
      .min(0, t('price_min'))
      .max(PRICE_MAX, t('price_max')),
    price_per_month_units: z.coerce.number().min(0, t('price_min')).max(PRICE_MAX, t('price_max')),
    price_currency: z.string(),
    session_duration_minutes: z.coerce.number().int().min(5, t('duration_min')),
  });
}

type FormValues = z.infer<ReturnType<typeof makeSchema>>;

/** Backend `fields.field` names → form field names, for inline server errors. */
const SERVER_FIELD_TO_FORM: Record<string, keyof FormValues> = {
  headline: 'headline',
  bio: 'bio',
  phone: 'phone',
  location_city: 'location_city',
  location_country: 'location_country',
  website_url: 'website_url',
  years_of_experience: 'years_of_experience',
  price_per_session: 'price_per_session_units',
  price_per_month: 'price_per_month_units',
  price_currency: 'price_currency',
  session_duration_minutes: 'session_duration_minutes',
  certifications: 'certifications',
  languages: 'languages',
};

function profileToForm(p: TrainerProfile): FormValues {
  return {
    headline: p.headline ?? '',
    bio: p.bio ?? '',
    phone: p.phone ?? '',
    location_city: p.location_city ?? '',
    location_country: (p.location_country ?? '').toUpperCase(),
    years_of_experience: p.years_of_experience ?? 0,
    certifications: p.certifications ?? [],
    languages: p.languages ?? [],
    website_url: p.website_url ?? '',
    accepting_clients: p.accepting_clients ?? false,
    price_per_session_units: (p.price_per_session ?? 0) / 100,
    price_per_month_units: (p.price_per_month ?? 0) / 100,
    price_currency: p.price_currency || 'EUR',
    session_duration_minutes: p.session_duration_minutes || 60,
  };
}

// ─── Skeleton loader ──────────────────────────────────────────────────────────

function FormSkeleton() {
  return (
    <div className="space-y-6">
      {[120, 200, 160, 100].map((h, i) => (
        <div
          key={i}
          className="rounded-xl bg-card border border-border/60 p-6 space-y-4 animate-pulse"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-muted" />
            <div className="space-y-2">
              <div className="h-4 w-36 bg-muted rounded" />
              <div className="h-3 w-52 bg-muted rounded" />
            </div>
          </div>
          <div className="space-y-3" style={{ height: h }}>
            <div className="h-9 bg-muted rounded" />
            {h > 120 && <div className="h-9 bg-muted rounded" />}
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Chip input (certifications, languages) ──────────────────────────────────

function ChipInput({
  values,
  onChange,
  placeholder,
  ariaLabel,
  limitReachedText,
}: {
  values: string[];
  onChange: (next: string[]) => void;
  placeholder: string;
  ariaLabel: string;
  limitReachedText: string;
}) {
  const [draft, setDraft] = useState('');
  const full = values.length >= LIST_MAX_ITEMS;

  const add = () => {
    const trimmed = draft.trim();
    if (!trimmed || full) return;
    if (values.some((v) => v.toLowerCase() === trimmed.toLowerCase())) {
      setDraft('');
      return;
    }
    onChange([...values, trimmed]);
    setDraft('');
  };

  const remove = (idx: number) => onChange(values.filter((_, i) => i !== idx));

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      add();
    } else if (e.key === 'Backspace' && !draft && values.length > 0) {
      remove(values.length - 1);
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex gap-2">
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={full ? limitReachedText : placeholder}
          aria-label={ariaLabel}
          maxLength={LIST_ITEM_MAX}
          disabled={full}
        />
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={add}
          disabled={full || !draft.trim()}
          aria-label={ariaLabel}
        >
          <Plus className="h-4 w-4" />
        </Button>
      </div>
      {values.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {values.map((v, i) => (
            <span
              key={`${v}-${i}`}
              className="inline-flex items-center gap-1 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-sm text-primary"
            >
              {v}
              <button
                type="button"
                onClick={() => remove(i)}
                className="ml-0.5 rounded-full p-0.5 hover:bg-primary/20 transition-colors"
                aria-label={`Remove ${v}`}
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Tag selector ─────────────────────────────────────────────────────────────

const TAG_CATEGORY_LABELS: Record<TrainerTagCategory, { en: string; hr: string }> = {
  training_type: { en: 'Training Type', hr: 'Vrsta treninga' },
  specialty: { en: 'Specialty', hr: 'Specijalizacija' },
  population: { en: 'Population', hr: 'Populacija' },
  goal: { en: 'Goal', hr: 'Cilj' },
};

const TAG_CATEGORY_BADGE: Record<TrainerTagCategory, string> = {
  training_type: 'bg-info/10 text-info ring-1 ring-inset ring-info/20',
  specialty:
    'bg-violet-500/10 text-violet-600 dark:text-violet-400 ring-1 ring-inset ring-violet-500/15',
  population: 'bg-success/10 text-success ring-1 ring-inset ring-success/20',
  goal: 'bg-warning/10 text-warning ring-1 ring-inset ring-warning/20',
};

const MAX_TAGS = 10;

function TagSelector({
  availableTags,
  selectedIds,
  onChange,
  saving,
}: {
  availableTags: TrainerTag[];
  selectedIds: Set<string>;
  onChange: (next: Set<string>) => void;
  saving: boolean;
}) {
  const t = useTranslations('Portfolio');
  const locale = useLocale();

  const grouped = useMemo(() => {
    const map = new Map<TrainerTagCategory, TrainerTag[]>();
    for (const tag of availableTags) {
      const list = map.get(tag.category) ?? [];
      list.push(tag);
      map.set(tag.category, list);
    }
    return map;
  }, [availableTags]);

  const toggle = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) {
      next.delete(id);
    } else {
      if (next.size >= MAX_TAGS) {
        toast.error(t('tag_limit_reached'));
        return;
      }
      next.add(id);
    }
    onChange(next);
  };

  if (availableTags.length === 0)
    return <p className="text-sm text-muted-foreground italic">{t('No tags available')}</p>;

  return (
    <div className="space-y-4">
      {Array.from(grouped.entries()).map(([category, tags]) => (
        <div key={category} className="space-y-2">
          <Label className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            {TAG_CATEGORY_LABELS[category]?.[locale as 'en' | 'hr'] ??
              TAG_CATEGORY_LABELS[category]?.en ??
              category}
          </Label>
          <div className="flex flex-wrap gap-2">
            {tags.map((tag) => {
              const selected = selectedIds.has(tag.id);
              return (
                <button
                  key={tag.id}
                  type="button"
                  disabled={saving}
                  onClick={() => toggle(tag.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition-all ${
                    selected
                      ? TAG_CATEGORY_BADGE[category]
                      : 'border border-border text-muted-foreground hover:border-primary/30 hover:text-foreground hover:bg-muted/50'
                  }`}
                >
                  {selected && <Check className="h-3 w-3 shrink-0" />}
                  {tag.name}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Social links card ────────────────────────────────────────────────────────

const URL_RE = /^https?:\/\/.+/;

function SocialLinksCard({ initialLinks }: { initialLinks: TrainerSocialLink[] }) {
  const t = useTranslations('Portfolio');
  const locale = useLocale();

  const [links, setLinks] = useState<TrainerSocialLink[]>(initialLinks);
  const [newPlatform, setNewPlatform] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newUrlError, setNewUrlError] = useState('');
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editUrl, setEditUrl] = useState('');
  const [editUrlError, setEditUrlError] = useState('');
  const [savingEditId, setSavingEditId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    setLinks(initialLinks);
  }, [initialLinks]);

  const usedPlatforms = new Set(links.map((l) => l.platform));
  const availablePlatforms = Object.keys(SOCIAL_PLATFORMS).filter((p) => !usedPlatforms.has(p));

  const handleAdd = async () => {
    const trimmed = withHttps(newUrl);
    if (!newPlatform || !trimmed) return;
    setNewUrl(trimmed);
    if (!URL_RE.test(trimmed)) {
      setNewUrlError(t('url_invalid'));
      return;
    }
    setNewUrlError('');
    setAdding(true);
    try {
      const res = await addSocialLink(newPlatform, trimmed, locale);
      setLinks((prev) => [...prev, res.data]);
      setNewPlatform('');
      setNewUrl('');
      toast.success(t('social_link_added'));
    } catch (e) {
      const detail = getErrorDetail(e);
      toast.error(
        detail === 'url_platform_mismatch' ? t('url_platform_mismatch') : getToastErrorMessage(e),
      );
    } finally {
      setAdding(false);
    }
  };

  const startEdit = (link: TrainerSocialLink) => {
    setEditingId(link.id);
    setEditUrl(link.url);
    setEditUrlError('');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditUrl('');
    setEditUrlError('');
  };

  const handleSaveEdit = async (id: string) => {
    const trimmed = withHttps(editUrl);
    if (!trimmed) return;
    setEditUrl(trimmed);
    if (!URL_RE.test(trimmed)) {
      setEditUrlError(t('url_invalid'));
      return;
    }
    setEditUrlError('');
    setSavingEditId(id);
    try {
      const res = await updateSocialLink(id, trimmed, locale);
      setLinks((prev) => prev.map((l) => (l.id === id ? res.data : l)));
      setEditingId(null);
      setEditUrl('');
      toast.success(t('social_link_updated'));
    } catch (e) {
      const detail = getErrorDetail(e);
      toast.error(
        detail === 'url_platform_mismatch' ? t('url_platform_mismatch') : getToastErrorMessage(e),
      );
    } finally {
      setSavingEditId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await deleteSocialLink(id, locale);
      setLinks((prev) => prev.filter((l) => l.id !== id));
      toast.success(t('social_link_removed'));
    } catch (e) {
      toast.error(getToastErrorMessage(e));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="rounded-xl bg-card border border-border/60 p-6 space-y-4">
      <SectionHeader
        icon={<Link2 className="w-5 h-5" />}
        title={t('Social Links')}
        description={t('social_links_description')}
      />

      <div className="space-y-2">
        {links.length === 0 && (
          <p className="text-sm text-muted-foreground italic py-2">{t('no_social_links')}</p>
        )}

        {links.map((link) => {
          const meta = getSocialMeta(link.platform);
          const Icon = meta.icon;
          const isEditing = editingId === link.id;
          const isSavingThis = savingEditId === link.id;
          const isDeletingThis = deletingId === link.id;
          const busy = isSavingThis || isDeletingThis;

          return (
            <div key={link.id} className="space-y-1">
              <div className="flex items-center gap-3 rounded-xl bg-muted/40 px-3 py-2.5 hover:bg-muted/60 transition-colors">
                {/* Branded icon */}
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${meta.brandBgClass}`}
                >
                  <Icon className="h-3.5 w-3.5 text-white" />
                </div>

                <span className="w-20 shrink-0 text-sm font-medium text-foreground">
                  {meta.label}
                </span>

                {isEditing ? (
                  <>
                    <Input
                      value={editUrl}
                      onChange={(e) => {
                        setEditUrl(e.target.value);
                        if (editUrlError) setEditUrlError('');
                      }}
                      placeholder="https://..."
                      className="flex-1 h-8 text-sm"
                      aria-label={`${meta.label} URL`}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleSaveEdit(link.id);
                        } else if (e.key === 'Escape') {
                          cancelEdit();
                        }
                      }}
                      autoFocus
                    />
                    <Button
                      type="button"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => handleSaveEdit(link.id)}
                      disabled={busy || !editUrl.trim()}
                      aria-label={t('Save Changes')}
                    >
                      {isSavingThis ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Check className="h-3.5 w-3.5" />
                      )}
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8"
                      onClick={cancelEdit}
                      disabled={busy}
                      aria-label={t('Cancel')}
                    >
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  </>
                ) : (
                  <>
                    <span className="flex-1 truncate text-sm text-muted-foreground">
                      {link.url}
                    </span>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 shrink-0"
                      onClick={() => startEdit(link)}
                      disabled={!!editingId || !!deletingId}
                      aria-label={`${t('Edit')} ${meta.label}`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 shrink-0 text-destructive hover:text-destructive"
                      onClick={() => handleDelete(link.id)}
                      disabled={isDeletingThis || !!editingId}
                      aria-label={`${t('Remove')} ${meta.label}`}
                    >
                      {isDeletingThis ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <X className="h-3.5 w-3.5" />
                      )}
                    </Button>
                  </>
                )}
              </div>
              {isEditing && editUrlError && (
                <p className="ml-12 text-xs text-destructive">{editUrlError}</p>
              )}
            </div>
          );
        })}

        {availablePlatforms.length > 0 && (
          <div className={`space-y-1.5 ${links.length > 0 ? 'pt-3 border-t border-border' : ''}`}>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
              <Select value={newPlatform} onValueChange={setNewPlatform}>
                <SelectTrigger className="w-full sm:w-[152px] shrink-0">
                  <SelectValue placeholder={t('platform_placeholder')} />
                </SelectTrigger>
                <SelectContent>
                  {availablePlatforms.map((p) => {
                    const m = getSocialMeta(p);
                    const PIcon = m.icon;
                    return (
                      <SelectItem key={p} value={p}>
                        <span className="flex items-center gap-2">
                          <span
                            className={`inline-flex h-5 w-5 items-center justify-center rounded ${m.brandBgClass}`}
                          >
                            <PIcon className="h-3 w-3 text-white" />
                          </span>
                          {m.label}
                        </span>
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>

              <div className="flex min-w-0 flex-1 gap-2">
                <Input
                  value={newUrl}
                  onChange={(e) => {
                    setNewUrl(e.target.value);
                    if (newUrlError) setNewUrlError('');
                  }}
                  placeholder={t('social_url_placeholder')}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAdd();
                    }
                  }}
                  className="min-w-0 flex-1"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleAdd}
                  disabled={adding || !newPlatform || !newUrl.trim()}
                >
                  {adding ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                  <span className="ml-2">{t('Add')}</span>
                </Button>
              </div>
            </div>
            {newUrlError && <p className="text-xs text-destructive sm:ml-[160px]">{newUrlError}</p>}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Main form ───────────────────────────────────────────────────────────────

export default function PortfolioForm({
  onStatusChange,
  onProfileChange,
}: {
  onStatusChange?: (status: PortfolioCompletionStatus) => void;
  onProfileChange?: (profile: TrainerProfile) => void;
} = {}) {
  const t = useTranslations('Portfolio');
  const locale = useLocale();

  const [profile, setProfile] = useState<TrainerProfile | null>(null);
  const [isFetching, setIsFetching] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [availableTags, setAvailableTags] = useState<TrainerTag[]>([]);
  const [selectedTagIds, setSelectedTagIds] = useState<Set<string>>(new Set());
  const [savingTags, setSavingTags] = useState(false);

  const [socialLinks, setSocialLinks] = useState<TrainerSocialLink[]>([]);
  const [galleryCount, setGalleryCount] = useState(0);

  // The photo uploader updates the shared profile context, so prefer it once loaded;
  // until then fall back to the flag on the portfolio response.
  const { profileImageUrl, profileLoaded } = useProfile();
  const hasProfilePhoto = profileLoaded ? !!profileImageUrl : !!profile?.has_profile_image;

  const schema = useMemo(() => makeSchema(t), [t]);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      headline: '',
      bio: '',
      phone: '',
      location_city: '',
      location_country: '',
      years_of_experience: 0,
      certifications: [],
      languages: [],
      website_url: '',
      accepting_clients: false,
      price_per_session_units: 0,
      price_per_month_units: 0,
      price_currency: 'EUR',
      session_duration_minutes: 60,
    },
  });
  const { isDirty } = form.formState;

  // Read through a ref so emitStatus stays stable: the mount-time fetch depends on it,
  // and a changing callback would refetch and reset the form while the trainer types.
  const liveStatusRef = useRef({ profilePhoto: hasProfilePhoto, dirty: isDirty });
  useEffect(() => {
    liveStatusRef.current = { profilePhoto: hasProfilePhoto, dirty: isDirty };
  }, [hasProfilePhoto, isDirty]);

  const emitStatus = useCallback(
    (
      p: TrainerProfile,
      tagCount: number,
      socialCount: number,
      galCount: number,
      values?: FormValues,
    ) => {
      onStatusChange?.({
        headline: values?.headline ?? p.headline ?? '',
        bio: values?.bio ?? p.bio ?? '',
        location: !!(
          (values?.location_city ?? p.location_city) ||
          (values?.location_country ?? p.location_country)
        ),
        pricing:
          (values?.price_per_session_units ?? p.price_per_session / 100) > 0 ||
          (values?.price_per_month_units ?? (p.price_per_month ?? 0) / 100) > 0,
        tagCount,
        socialCount,
        galleryCount: galCount,
        published: p.is_published,
        ...liveStatusRef.current,
      });
    },
    [onStatusChange],
  );

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [portfolioRes, tagsRes] = await Promise.all([
          getTrainerPortfolio(locale),
          getTrainerTags(locale),
        ]);
        if (!active) return;
        const p = portfolioRes.data;
        setProfile(p);
        onProfileChange?.(p);
        form.reset(profileToForm(p));
        setAvailableTags(tagsRes.data);

        // Tags come with the trainer's own portfolio and links from /me/social-links.
        // (The public profile 404s while unpublished, which hid saved tags/links and
        // made the next tag click overwrite them.)
        const tags = p.tags ?? [];
        setSelectedTagIds(new Set(tags.map((tag) => tag.id)));
        let links: TrainerSocialLink[] = [];
        try {
          links = (await getMySocialLinks(locale)).data ?? [];
        } catch (e) {
          if (active) toast.error(getToastErrorMessage(e));
        }
        if (!active) return;
        setSocialLinks(links);
        emitStatus(p, tags.length, links.length, galleryCount);
      } catch (e) {
        if (active) toast.error(getToastErrorMessage(e));
      } finally {
        if (active) setIsFetching(false);
      }
    })();
    return () => {
      active = false;
    };
    // Mount-time fetch — re-running on galleryCount/onProfileChange changes would re-trigger network requests.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locale, form, emitStatus]);

  const onSubmit = useCallback(
    async (values: FormValues) => {
      setIsSaving(true);
      try {
        const res = await updateTrainerPortfolio(
          {
            headline: values.headline.trim(),
            bio: values.bio.trim(),
            phone: values.phone.trim(),
            location_city: values.location_city.trim(),
            location_country: values.location_country.trim().toUpperCase(),
            years_of_experience: values.years_of_experience,
            certifications: values.certifications,
            languages: values.languages,
            website_url: values.website_url.trim(),
            accepting_clients: values.accepting_clients,
            price_per_session: Math.round(values.price_per_session_units * 100),
            price_per_month: Math.round(values.price_per_month_units * 100),
            price_currency: values.price_currency,
            session_duration_minutes: values.session_duration_minutes,
          },
          locale,
        );
        setProfile(res.data);
        onProfileChange?.(res.data);
        form.reset(profileToForm(res.data));
        emitStatus(res.data, selectedTagIds.size, socialLinks.length, galleryCount, values);
        toast.success(t('Portfolio updated'));
      } catch (e) {
        const message = getToastErrorMessage(e);
        const formField = SERVER_FIELD_TO_FORM[String(getErrorFields(e)?.field ?? '')];
        if (formField) form.setError(formField, { type: 'server', message }, { shouldFocus: true });
        toast.error(message);
      } finally {
        setIsSaving(false);
      }
    },
    [locale, form, t, emitStatus, selectedTagIds, socialLinks, galleryCount, onProfileChange],
  );

  useEffect(() => {
    if (profile) {
      emitStatus(profile, selectedTagIds.size, socialLinks.length, galleryCount);
    }
  }, [galleryCount, profile, selectedTagIds, socialLinks, emitStatus, hasProfilePhoto, isDirty]);

  const handleTagChange = useCallback(
    async (next: Set<string>) => {
      const previous = selectedTagIds;
      setSelectedTagIds(next);
      setSavingTags(true);
      try {
        await setMyTrainerTags(Array.from(next), locale);
        if (profile) emitStatus(profile, next.size, socialLinks.length, galleryCount);
        toast.success(t('tags_updated'));
      } catch (e) {
        setSelectedTagIds(previous); // keep the UI in sync with what is saved
        toast.error(getToastErrorMessage(e));
      } finally {
        setSavingTags(false);
      }
    },
    [locale, t, profile, socialLinks, emitStatus, galleryCount, selectedTagIds],
  );

  if (isFetching) return <FormSkeleton />;

  const headlineLen = form.watch('headline')?.length ?? 0;
  const bioLen = form.watch('bio')?.length ?? 0;

  return (
    <div className="space-y-6">
      {/* Cover photo — portfolio hero, leads discovery cards */}
      <CoverPhotoUpload />

      <Form {...form}>
        <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Profile Information */}
          <div className="rounded-xl bg-card border border-border/60 p-6 space-y-5">
            <SectionHeader
              icon={<User className="w-5 h-5" />}
              title={t('Profile Information')}
              description={t('profile_information_description')}
            />

            {/* Required to publish, so it lives here too (same uploader as Settings). */}
            <div id="portfolio-profile-photo" className="scroll-mt-32">
              <ProfilePictureUpload />
            </div>

            <FormField
              control={form.control}
              name="headline"
              render={({ field }: { field: ControllerRenderProps<FormValues, 'headline'> }) => (
                <FormItem>
                  <div className="flex items-baseline justify-between">
                    <FormLabel>{t('Headline')}</FormLabel>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {headlineLen}/{PORTFOLIO_LIMITS.HEADLINE_MAX}
                    </span>
                  </div>
                  <FormControl>
                    <Input
                      placeholder={t('headline_placeholder')}
                      maxLength={PORTFOLIO_LIMITS.HEADLINE_MAX}
                      {...field}
                    />
                  </FormControl>
                  <p className="text-xs text-muted-foreground">{t('headline_help')}</p>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="bio"
              render={({ field }: { field: ControllerRenderProps<FormValues, 'bio'> }) => (
                <FormItem id="portfolio-bio" className="scroll-mt-32">
                  <div className="flex items-baseline justify-between">
                    <FormLabel>{t('Bio')}</FormLabel>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {bioLen}/{PORTFOLIO_LIMITS.BIO_MAX}
                    </span>
                  </div>
                  <FormControl>
                    <Textarea
                      placeholder={t('bio_placeholder')}
                      rows={5}
                      maxLength={PORTFOLIO_LIMITS.BIO_MAX}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <FormField
                control={form.control}
                name="phone"
                render={({ field }: { field: ControllerRenderProps<FormValues, 'phone'> }) => (
                  <FormItem>
                    <FormLabel>{t('Phone')}</FormLabel>
                    <FormControl>
                      <Input
                        type="tel"
                        autoComplete="tel"
                        maxLength={PHONE_MAX}
                        placeholder={t('phone_placeholder')}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="website_url"
                render={({
                  field,
                }: {
                  field: ControllerRenderProps<FormValues, 'website_url'>;
                }) => (
                  <FormItem>
                    <FormLabel>{t('Website')}</FormLabel>
                    <FormControl>
                      <Input
                        type="url"
                        inputMode="url"
                        placeholder={t('website_placeholder')}
                        {...field}
                        onBlur={() => {
                          const fixed = withHttps(field.value);
                          if (fixed !== field.value) {
                            form.setValue('website_url', fixed, {
                              shouldDirty: true,
                              shouldValidate: true,
                            });
                          }
                          field.onBlur();
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </div>

          {/* Location + Availability — side by side */}
          <div className="grid sm:grid-cols-2 gap-6">
            {/* Location */}
            <div className="rounded-xl bg-card border border-border/60 p-6 space-y-5">
              <SectionHeader icon={<MapPin className="w-5 h-5" />} title={t('Location')} />
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="location_city"
                  render={({
                    field,
                  }: {
                    field: ControllerRenderProps<FormValues, 'location_city'>;
                  }) => (
                    <FormItem>
                      <FormLabel>{t('City')}</FormLabel>
                      <FormControl>
                        <Input
                          placeholder={t('city_placeholder')}
                          maxLength={CITY_MAX}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="location_country"
                  render={({
                    field,
                  }: {
                    field: ControllerRenderProps<FormValues, 'location_country'>;
                  }) => (
                    <FormItem>
                      <FormLabel>
                        {t('Country')}{' '}
                        <span className="text-xs font-normal text-muted-foreground">(e.g. HR)</span>
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder={t('country_placeholder')}
                          maxLength={2}
                          autoComplete="country"
                          {...field}
                          onChange={(e) => field.onChange(e.target.value.toUpperCase())}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {/* Availability */}
            <div className="rounded-xl bg-card border border-border/60 p-6 space-y-4">
              <SectionHeader
                icon={<CalendarClock className="w-5 h-5" />}
                title={t('Availability')}
              />
              <FormField
                control={form.control}
                name="accepting_clients"
                render={({
                  field,
                }: {
                  field: ControllerRenderProps<FormValues, 'accepting_clients'>;
                }) => (
                  <FormItem className="flex items-center justify-between gap-4 space-y-0 rounded-xl bg-muted/50 p-4">
                    <div>
                      <FormLabel className="text-sm font-medium cursor-pointer">
                        {t('Accepting clients')}
                      </FormLabel>
                      <p className="text-sm text-muted-foreground mt-0.5">
                        {t('accepting_clients_description')}
                      </p>
                    </div>
                    <FormControl>
                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>
          </div>

          {/* Experience + Pricing — side by side */}
          <div className="grid sm:grid-cols-2 gap-6">
            {/* Experience & Skills */}
            <div className="rounded-xl bg-card border border-border/60 p-6 space-y-5">
              <SectionHeader
                icon={<Award className="w-5 h-5" />}
                title={t('Experience & Skills')}
              />

              <FormField
                control={form.control}
                name="years_of_experience"
                render={({
                  field,
                }: {
                  field: ControllerRenderProps<FormValues, 'years_of_experience'>;
                }) => (
                  <FormItem className="max-w-[140px]">
                    <FormLabel>{t('Years of Experience')}</FormLabel>
                    <FormControl>
                      <Input type="number" min={0} max={YEARS_MAX} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="certifications"
                render={({
                  field,
                }: {
                  field: ControllerRenderProps<FormValues, 'certifications'>;
                }) => (
                  <FormItem>
                    <FormLabel>{t('Certifications')}</FormLabel>
                    <FormControl>
                      <ChipInput
                        values={field.value}
                        onChange={field.onChange}
                        placeholder={t('certifications_placeholder')}
                        ariaLabel={t('Certifications')}
                        limitReachedText={t('list_max_items')}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="languages"
                render={({ field }: { field: ControllerRenderProps<FormValues, 'languages'> }) => (
                  <FormItem>
                    <FormLabel>{t('Languages')}</FormLabel>
                    <FormControl>
                      <ChipInput
                        values={field.value}
                        onChange={field.onChange}
                        placeholder={t('languages_placeholder')}
                        ariaLabel={t('Languages')}
                        limitReachedText={t('list_max_items')}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Pricing */}
            <div className="rounded-xl bg-card border border-border/60 p-6 space-y-5">
              <SectionHeader
                icon={<DollarSign className="w-5 h-5" />}
                title={t('Pricing')}
                description={t('pricing_description')}
              />
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="price_per_session_units"
                  render={({
                    field,
                  }: {
                    field: ControllerRenderProps<FormValues, 'price_per_session_units'>;
                  }) => (
                    <FormItem className="col-span-2">
                      <FormLabel>{t('Price per session')}</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={0}
                          max={PRICE_MAX}
                          step="0.01"
                          inputMode="decimal"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="price_per_month_units"
                  render={({
                    field,
                  }: {
                    field: ControllerRenderProps<FormValues, 'price_per_month_units'>;
                  }) => (
                    <FormItem className="col-span-2">
                      <FormLabel>{t('monthly_price_label')}</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={0}
                          max={PRICE_MAX}
                          step="0.01"
                          inputMode="decimal"
                          {...field}
                        />
                      </FormControl>
                      <p className="text-xs text-muted-foreground mt-1">
                        {t('monthly_price_hint')}
                      </p>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="price_currency"
                  render={({
                    field,
                  }: {
                    field: ControllerRenderProps<FormValues, 'price_currency'>;
                  }) => (
                    <FormItem>
                      <FormLabel>{t('Currency')}</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {CURRENCIES.map((c) => (
                            <SelectItem key={c} value={c}>
                              {c}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="session_duration_minutes"
                  render={({
                    field,
                  }: {
                    field: ControllerRenderProps<FormValues, 'session_duration_minutes'>;
                  }) => (
                    <FormItem>
                      <FormLabel>{t('Session duration')}</FormLabel>
                      <Select
                        onValueChange={(v) => field.onChange(Number(v))}
                        value={String(field.value)}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {SESSION_DURATIONS.map((d) => (
                            <SelectItem key={d} value={String(d)}>
                              {d} {t('minutes')}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>
          </div>

          {/* Save — right-aligned */}
          <div className="flex justify-end">
            <Button type="submit" disabled={isSaving} className="min-w-[160px] rounded-full">
              {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isSaving ? t('Saving') : t('Save Changes')}
            </Button>
          </div>
        </form>
      </Form>

      {/* Tags */}
      <div
        id="portfolio-tags"
        className="rounded-xl bg-card border border-border/60 p-6 space-y-4 scroll-mt-32"
      >
        <SectionHeader
          icon={<Tag className="w-5 h-5" />}
          title={t('Tags')}
          description={t('tags_description')}
        />
        {selectedTagIds.size === 0 && (
          <p className="text-sm text-amber-600 dark:text-amber-400">{t('tags_required_hint')}</p>
        )}
        <TagSelector
          availableTags={availableTags}
          selectedIds={selectedTagIds}
          onChange={handleTagChange}
          saving={savingTags}
        />
      </div>

      {/* Social links */}
      <SocialLinksCard initialLinks={socialLinks} />

      {/* Gallery */}
      <GalleryCard onCountChange={setGalleryCount} slug={profile?.slug} />
    </div>
  );
}
