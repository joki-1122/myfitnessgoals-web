'use client';

import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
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
import { AlertCircle, Loader2, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import dynamicIconImports from 'lucide-react/dynamicIconImports';
import {
  getAdminTrainerTags,
  createAdminTrainerTag,
  updateAdminTrainerTag,
  deleteAdminTrainerTag,
} from '@/lib/adminServices';
import type { AdminTrainerTag } from '@/lib/adminServices';
import type { TrainerTagCategory, CreateTrainerTag } from '@/models/trainer-tag';

// ─── Dynamic icon rendering ─────────────────────────────────────────────────

type IconName = keyof typeof dynamicIconImports;
const ALL_ICON_NAMES = Object.keys(dynamicIconImports) as IconName[];

const iconComponentCache = new Map<
  string,
  React.LazyExoticComponent<React.ComponentType<{ className?: string }>>
>();

function getLazyIcon(
  name: string,
): React.LazyExoticComponent<React.ComponentType<{ className?: string }>> | null {
  if (!(name in dynamicIconImports)) return null;
  let cached = iconComponentCache.get(name);
  if (!cached) {
    cached = lazy(dynamicIconImports[name as IconName]);
    iconComponentCache.set(name, cached);
  }
  return cached;
}

function DynamicIcon({ name, className }: { name: string; className?: string }) {
  const LazyIcon = getLazyIcon(name);
  if (!LazyIcon) return <span className={className}>{name}</span>;
  return (
    <Suspense fallback={<div className={`animate-pulse rounded bg-muted ${className}`} />}>
      <LazyIcon className={className} />
    </Suspense>
  );
}

// ─── Icon picker ─────────────────────────────────────────────────────────────

const VISIBLE_COUNT = 60;

function IconPicker({ value, onChange }: { value: string; onChange: (name: string) => void }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [visibleCount, setVisibleCount] = useState(VISIBLE_COUNT);
  const scrollRef = useRef<HTMLDivElement>(null);

  const filtered = useMemo(() => {
    if (!search) return ALL_ICON_NAMES;
    const q = search.toLowerCase();
    return ALL_ICON_NAMES.filter((name) => name.includes(q));
  }, [search]);

  const visible = filtered.slice(0, visibleCount);

  useEffect(() => {
    if (open) {
      setSearch('');
      setVisibleCount(VISIBLE_COUNT);
    }
  }, [open]);

  const handleScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 40) {
      setVisibleCount((prev) => Math.min(prev + VISIBLE_COUNT, filtered.length));
    }
  }, [filtered.length]);

  return (
    <div className="space-y-1">
      <Label>Icon (optional)</Label>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button variant="outline" className="w-full justify-start gap-2 font-normal h-9">
            {value ? (
              <>
                <DynamicIcon name={value} className="h-4 w-4" />
                <span className="text-sm">{value}</span>
              </>
            ) : (
              <span className="text-muted-foreground text-sm">Select an icon...</span>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[320px] p-0" align="start">
          <div className="flex items-center border-b px-3 py-2">
            <Search className="mr-2 h-4 w-4 shrink-0 text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setVisibleCount(VISIBLE_COUNT);
              }}
              placeholder="Search icons..."
              className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              autoFocus
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="ml-1 text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <div
            ref={scrollRef}
            onScroll={handleScroll}
            className="max-h-[240px] overflow-y-auto p-2"
          >
            {filtered.length === 0 ? (
              <p className="py-4 text-center text-sm text-muted-foreground">No icons found</p>
            ) : (
              <div className="grid grid-cols-8 gap-1">
                {visible.map((name) => {
                  const isSelected = value === name;
                  return (
                    <button
                      key={name}
                      type="button"
                      title={name}
                      className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
                        isSelected ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'
                      }`}
                      onClick={() => {
                        onChange(name);
                        setOpen(false);
                      }}
                    >
                      <DynamicIcon name={name} className="h-4 w-4" />
                    </button>
                  );
                })}
              </div>
            )}
            {visibleCount < filtered.length && (
              <p className="pt-2 text-center text-xs text-muted-foreground">
                {filtered.length - visibleCount} more — scroll or search to find
              </p>
            )}
          </div>
          {value && (
            <div className="border-t px-2 py-1.5">
              <Button
                variant="ghost"
                size="sm"
                className="w-full h-7 text-xs text-muted-foreground"
                onClick={() => {
                  onChange('');
                  setOpen(false);
                }}
              >
                <X className="mr-1 h-3 w-3" />
                Clear icon
              </Button>
            </div>
          )}
        </PopoverContent>
      </Popover>
    </div>
  );
}

// ─── Constants ───────────────────────────────────────────────────────────────

const CATEGORIES: { value: TrainerTagCategory; label: string }[] = [
  { value: 'training_type', label: 'Training Type' },
  { value: 'specialty', label: 'Specialty' },
  { value: 'population', label: 'Population' },
  { value: 'goal', label: 'Goal' },
];

const CATEGORY_LABELS: Record<TrainerTagCategory, string> = {
  training_type: 'Training Type',
  specialty: 'Specialty',
  population: 'Population',
  goal: 'Goal',
};

const CATEGORY_BADGE_CLASS: Record<TrainerTagCategory, string> = {
  training_type: 'border-info/30 bg-info/10 text-info',
  specialty: 'border-primary/30 bg-primary/10 text-primary',
  population: 'border-success/30 bg-success/10 text-success',
  goal: 'border-warning/30 bg-warning/10 text-warning',
};

const emptyForm = (): CreateTrainerTag => ({
  slug: '',
  name_en: '',
  name_hr: '',
  category: 'training_type',
  icon: '',
  sort_order: 0,
});

// ─── Form dialog ─────────────────────────────────────────────────────────────

interface TagFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initial?: AdminTrainerTag | null;
  onSave: (data: CreateTrainerTag) => Promise<void>;
  saving: boolean;
}

function TagFormDialog({ open, onOpenChange, initial, onSave, saving }: TagFormDialogProps) {
  const [form, setForm] = useState<CreateTrainerTag>(emptyForm());
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setForm(
        initial
          ? {
              slug: initial.slug,
              name_en: initial.name_en,
              name_hr: initial.name_hr,
              category: initial.category,
              icon: initial.icon ?? '',
              sort_order: initial.sort_order,
            }
          : emptyForm(),
      );
      setError(null);
    }
  }, [open, initial]);

  const set = <K extends keyof CreateTrainerTag>(key: K, value: CreateTrainerTag[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async () => {
    if (!form.slug.trim()) {
      setError('Slug is required');
      return;
    }
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.slug)) {
      setError('Slug must be lowercase alphanumeric with hyphens (e.g. "strength-training")');
      return;
    }
    if (!form.name_en.trim()) {
      setError('Name (English) is required');
      return;
    }
    if (!form.name_hr.trim()) {
      setError('Name (Croatian) is required');
      return;
    }
    setError(null);
    const payload: CreateTrainerTag = {
      ...form,
      icon: form.icon?.trim() || undefined,
    };
    await onSave(payload);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{initial ? 'Edit Trainer Tag' : 'Create Trainer Tag'}</DialogTitle>
          <DialogDescription>
            {initial
              ? 'Update the trainer tag details.'
              : 'Add a new trainer tag for portfolio profiles.'}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-2">
          <div className="space-y-1">
            <Label htmlFor="slug">
              Slug <span className="text-destructive">*</span>
            </Label>
            <Input
              id="slug"
              value={form.slug}
              onChange={(e) => set('slug', e.target.value.toLowerCase().replace(/\s+/g, '-'))}
              placeholder="strength-training"
            />
            <p className="text-xs text-muted-foreground">
              Unique identifier. Lowercase letters, numbers, and hyphens only.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label htmlFor="name_en">
                Name (English) <span className="text-destructive">*</span>
              </Label>
              <Input
                id="name_en"
                value={form.name_en}
                onChange={(e) => set('name_en', e.target.value)}
                placeholder="Strength Training"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="name_hr">
                Name (Croatian) <span className="text-destructive">*</span>
              </Label>
              <Input
                id="name_hr"
                value={form.name_hr}
                onChange={(e) => set('name_hr', e.target.value)}
                placeholder="Trening snage"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label>
                Category <span className="text-destructive">*</span>
              </Label>
              <Select
                value={form.category}
                onValueChange={(v) => set('category', v as TrainerTagCategory)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="sort_order">Sort Order</Label>
              <Input
                id="sort_order"
                type="number"
                min={0}
                value={form.sort_order}
                onChange={(e) => set('sort_order', parseInt(e.target.value, 10) || 0)}
              />
            </div>
          </div>

          <IconPicker value={form.icon ?? ''} onChange={(name) => set('icon', name)} />

          {error && (
            <div className="flex items-center gap-2 text-sm text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            className="rounded-full"
            onClick={() => onOpenChange(false)}
            disabled={saving}
          >
            Cancel
          </Button>
          <Button className="rounded-full" onClick={handleSubmit} disabled={saving}>
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {initial ? 'Save Changes' : 'Create'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Main tab ────────────────────────────────────────────────────────────────

export function TrainerTagsTab({
  token,
  tableMaxHeight = 'calc(100vh - 435px)',
}: {
  token: string;
  tableMaxHeight?: string;
}) {
  const [tags, setTags] = useState<AdminTrainerTag[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<AdminTrainerTag | null>(null);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<AdminTrainerTag | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [globalError, setGlobalError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getAdminTrainerTags(token);
      setTags(data);
    } catch {
      setGlobalError('Failed to load trainer tags');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const list =
      categoryFilter === 'all' ? tags : tags.filter((t) => t.category === categoryFilter);
    return list.sort((a, b) => {
      if (a.category !== b.category) return a.category.localeCompare(b.category);
      return a.sort_order - b.sort_order;
    });
  }, [tags, categoryFilter]);

  const groupedTags = useMemo(() => {
    const groups: Record<string, AdminTrainerTag[]> = {};
    for (const tag of filtered) {
      const key = tag.category;
      if (!groups[key]) groups[key] = [];
      groups[key].push(tag);
    }
    return groups;
  }, [filtered]);

  const handleCreate = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const handleEdit = (tag: AdminTrainerTag) => {
    setEditing(tag);
    setDialogOpen(true);
  };

  const handleSave = async (data: CreateTrainerTag) => {
    setSaving(true);
    try {
      if (editing) {
        await updateAdminTrainerTag(token, editing.id, data);
      } else {
        await createAdminTrainerTag(token, data);
      }
      setDialogOpen(false);
      await load();
    } catch {
      setGlobalError(editing ? 'Failed to update trainer tag' : 'Failed to create trainer tag');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteAdminTrainerTag(token, deleteTarget.id);
      setDeleteTarget(null);
      await load();
    } catch {
      setGlobalError('Failed to delete trainer tag');
    } finally {
      setDeleting(false);
    }
  };

  const tagCount = tags.length;
  const categoryCount = new Set(tags.map((t) => t.category)).size;

  return (
    <>
      <Card className="rounded-xl bg-card border border-border/60 shadow-none">
        <CardHeader>
          <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <CardTitle className="text-[15px] font-medium">Trainer Tags</CardTitle>
              <CardDescription>
                Manage tags used in trainer portfolio profiles.{' '}
                {tagCount > 0 && (
                  <span className="text-muted-foreground">
                    {tagCount} tags across {categoryCount} categories
                  </span>
                )}
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="w-40 h-9 text-sm">
                  <SelectValue placeholder="All categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All categories</SelectItem>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {categoryFilter !== 'all' && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-9 rounded-full text-xs text-muted-foreground px-2"
                  onClick={() => setCategoryFilter('all')}
                >
                  Clear
                </Button>
              )}
              <Button onClick={handleCreate} className="h-9 rounded-full">
                <Plus className="mr-2 h-4 w-4" />
                Create Tag
              </Button>
            </div>
          </div>

          {globalError && (
            <div className="flex items-center gap-2 text-sm text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {globalError}
            </div>
          )}
        </CardHeader>
        <CardContent>
          <Table
            containerClassName="overflow-auto scrollbar-thin"
            style={{ maxHeight: tableMaxHeight, minHeight: '200px' }}
          >
            <TableHeader className="sticky top-0 z-20 bg-secondary border-b border-border">
              <TableRow>
                <TableHead>Category</TableHead>
                <TableHead>Slug</TableHead>
                <TableHead>Name (EN)</TableHead>
                <TableHead>Name (HR)</TableHead>
                <TableHead>Icon</TableHead>
                <TableHead className="text-center">Order</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
                    Loading...
                  </TableCell>
                </TableRow>
              ) : filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
                    No trainer tags found.
                  </TableCell>
                </TableRow>
              ) : (
                Object.entries(groupedTags).map(([category, categoryTags]) =>
                  categoryTags.map((tag) => (
                    <TableRow key={tag.id}>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={`text-[11px] whitespace-nowrap ${CATEGORY_BADGE_CLASS[category as TrainerTagCategory] ?? ''}`}
                        >
                          {CATEGORY_LABELS[category as TrainerTagCategory] ?? category}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <code className="text-xs bg-muted px-1.5 py-0.5 rounded">{tag.slug}</code>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm">{tag.name_en}</span>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm">{tag.name_hr}</span>
                      </TableCell>
                      <TableCell>
                        {tag.icon ? (
                          // justify-center so icon+slug line up with the
                          // centered "—" placeholder on iconless rows.
                          <div className="flex items-center justify-center gap-1.5">
                            <DynamicIcon
                              name={tag.icon}
                              className="h-4 w-4 text-muted-foreground"
                            />
                            <span className="text-xs text-muted-foreground">{tag.icon}</span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground text-xs">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        <span className="text-sm tabular-nums">{tag.sort_order}</span>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => handleEdit(tag)}
                            title="Edit"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive hover:text-destructive"
                            onClick={() => setDeleteTarget(tag)}
                            title="Delete"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  )),
                )
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Create / Edit dialog */}
      <TagFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        initial={editing}
        onSave={handleSave}
        saving={saving}
      />

      {/* Delete confirmation dialog */}
      <Dialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Trainer Tag</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete &quot;{deleteTarget?.name_en}&quot;? This will remove
              the tag from all trainer profiles.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              className="rounded-full"
              onClick={() => setDeleteTarget(null)}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              className="rounded-full"
              onClick={handleDeleteConfirm}
              disabled={deleting}
            >
              {deleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
