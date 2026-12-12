'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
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
import { AlertCircle, ImagePlus, Loader2, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import {
  getAdminExerciseTemplates,
  createAdminExerciseTemplate,
  updateAdminExerciseTemplate,
  deleteAdminExerciseTemplate,
  uploadAdminExerciseImage,
} from '@/lib/adminServices';
import type { AdminExerciseTemplate, AdminCreateExerciseTemplate } from '@/models/exercise';
import { Equipment, ExerciseModality, MuscleGroup } from '@/constants/enums';
import { MultiSelect } from '@/components/app-multi-select';
import { PaginationControls } from './_billing-shared';

const PAGE_SIZE = 20;
const DESC_MAX = 70;

const MODALITY_LABELS: Record<ExerciseModality, string> = {
  weight_and_reps: 'Weight & Reps',
  bodyweight_reps: 'Bodyweight Reps',
  weighted_bodyweight: 'Weighted Bodyweight',
  assisted_bodyweight: 'Assisted Bodyweight',
  duration: 'Duration',
  duration_and_weight: 'Duration & Weight',
  distance_and_duration: 'Distance & Duration',
  weight_and_distance: 'Weight & Distance',
};

function truncate(s: string, max: number) {
  return s.length > max ? s.slice(0, max) + '…' : s;
}

const emptyForm = (): AdminCreateExerciseTemplate => ({
  name_en: '',
  name_hr: '',
  description_en: '',
  description_hr: '',
  link: '',
  modality: ExerciseModality.WeightAndReps,
  primary_muscle_groups: [],
  secondary_muscle_groups: [],
  equipments: [],
});

interface ExerciseFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initial?: AdminExerciseTemplate | null;
  onSave: (data: AdminCreateExerciseTemplate) => Promise<void>;
  saving: boolean;
}

function ExerciseFormDialog({
  open,
  onOpenChange,
  initial,
  onSave,
  saving,
}: ExerciseFormDialogProps) {
  const [form, setForm] = useState<AdminCreateExerciseTemplate>(emptyForm());
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setForm(
        initial
          ? {
              name_en: initial.name_en,
              name_hr: initial.name_hr,
              description_en: initial.description_en,
              description_hr: initial.description_hr,
              link: initial.link ?? '',
              modality: initial.modality,
              primary_muscle_groups: initial.primary_muscle_groups,
              secondary_muscle_groups: initial.secondary_muscle_groups,
              equipments: initial.equipments,
            }
          : emptyForm(),
      );
      setError(null);
    }
  }, [open, initial]);

  const set = <K extends keyof AdminCreateExerciseTemplate>(
    key: K,
    value: AdminCreateExerciseTemplate[K],
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async () => {
    if (!form.name_en.trim()) {
      setError('Name (English) is required');
      return;
    }
    if (!form.name_hr.trim()) {
      setError('Name (Croatian) is required');
      return;
    }
    if (!form.description_en.trim()) {
      setError('Description (English) is required');
      return;
    }
    if (!form.description_hr.trim()) {
      setError('Description (Croatian) is required');
      return;
    }
    if (form.primary_muscle_groups.length === 0) {
      setError('At least one primary muscle group is required');
      return;
    }
    if (form.equipments.length === 0) {
      setError('At least one equipment is required');
      return;
    }
    setError(null);
    await onSave(form);
  };

  const muscleOptions = Object.values(MuscleGroup);
  const equipmentOptions = Object.values(Equipment);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {initial ? 'Edit Exercise Template' : 'Create Exercise Template'}
          </DialogTitle>
          <DialogDescription>
            {initial
              ? 'Update the system exercise template.'
              : 'Add a new system exercise template visible to all users.'}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-2">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label htmlFor="name_en">Name (English)</Label>
              <Input
                id="name_en"
                value={form.name_en}
                onChange={(e) => set('name_en', e.target.value)}
                placeholder="Bench Press"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="name_hr">Name (Croatian)</Label>
              <Input
                id="name_hr"
                value={form.name_hr}
                onChange={(e) => set('name_hr', e.target.value)}
                placeholder="Potisak na klupi"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label htmlFor="description_en">Description (English)</Label>
              <Textarea
                id="description_en"
                value={form.description_en}
                onChange={(e) => set('description_en', e.target.value)}
                placeholder="A chest compound movement"
                rows={3}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="description_hr">Description (Croatian)</Label>
              <Textarea
                id="description_hr"
                value={form.description_hr}
                onChange={(e) => set('description_hr', e.target.value)}
                placeholder="Složena vježba za prsa"
                rows={3}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label>Modality</Label>
              <Select
                value={form.modality}
                onValueChange={(v) => set('modality', v as ExerciseModality)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.values(ExerciseModality).map((m) => (
                    <SelectItem key={m} value={m}>
                      {MODALITY_LABELS[m]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="link">Link (optional)</Label>
              <Input
                id="link"
                value={form.link ?? ''}
                onChange={(e) => set('link', e.target.value)}
                placeholder="https://example.com/exercise"
              />
            </div>
          </div>

          <div className="space-y-1">
            <Label>
              Primary Muscle Groups <span className="text-destructive">*</span>
            </Label>
            <MultiSelect
              options={muscleOptions}
              selected={form.primary_muscle_groups}
              onChange={(val) => set('primary_muscle_groups', val)}
              placeholder="Select primary muscles"
            />
          </div>

          <div className="space-y-1">
            <Label>Secondary Muscle Groups</Label>
            <MultiSelect
              options={muscleOptions}
              selected={form.secondary_muscle_groups}
              onChange={(val) => set('secondary_muscle_groups', val)}
              placeholder="Select secondary muscles"
            />
          </div>

          <div className="space-y-1">
            <Label>
              Equipment <span className="text-destructive">*</span>
            </Label>
            <MultiSelect
              options={equipmentOptions}
              selected={form.equipments}
              onChange={(val) => set('equipments', val)}
              placeholder="Select equipment"
            />
          </div>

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

export function ExerciseTemplatesTab({
  token,
  tableMaxHeight = 'calc(100vh - 435px)',
}: {
  token: string;
  tableMaxHeight?: string;
}) {
  const [templates, setTemplates] = useState<AdminExerciseTemplate[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Client-side filters
  const [muscleFilter, setMuscleFilter] = useState('all');
  const [equipmentFilter, setEquipmentFilter] = useState('all');

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<AdminExerciseTemplate | null>(null);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<AdminExerciseTemplate | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [uploadTarget, setUploadTarget] = useState<AdminExerciseTemplate | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [globalError, setGlobalError] = useState<string | null>(null);

  const load = useCallback(
    async (p: number, q: string, muscle: string, equipment: string) => {
      setLoading(true);
      try {
        const data = await getAdminExerciseTemplates(
          token,
          p,
          PAGE_SIZE,
          q || undefined,
          muscle !== 'all' ? muscle : undefined,
          equipment !== 'all' ? equipment : undefined,
        );
        setTemplates(data.items);
        setTotalPages(data.total_pages);
      } catch {
        setGlobalError('Failed to load exercise templates');
      } finally {
        setLoading(false);
      }
    },
    [token],
  );

  useEffect(() => {
    load(page, search, muscleFilter, equipmentFilter);
  }, [load, page, search, muscleFilter, equipmentFilter]);

  // Page reset on filter change is co-located in the onValueChange handlers
  // below so the page + filter updates batch into one render — avoids a
  // wasted fetch at the stale page before a second render resets to page 1.

  useEffect(() => {
    return () => {
      if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    };
  }, []);

  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    searchDebounceRef.current = setTimeout(() => {
      setPage(1);
      setSearch(value);
    }, 400);
  };

  // Filter-change handlers reset page in the same event as the filter update.
  // React batches both setState calls so the load effect re-runs exactly once
  // with the new (filter, page=1) pair.
  const handleMuscleFilterChange = (value: string) => {
    setMuscleFilter(value);
    setPage(1);
  };
  const handleEquipmentFilterChange = (value: string) => {
    setEquipmentFilter(value);
    setPage(1);
  };

  const handleCreate = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const handleEdit = (t: AdminExerciseTemplate) => {
    setEditing(t);
    setDialogOpen(true);
  };

  const handleSave = async (data: AdminCreateExerciseTemplate) => {
    setSaving(true);
    try {
      if (editing) {
        await updateAdminExerciseTemplate(token, editing.id, data);
      } else {
        await createAdminExerciseTemplate(token, data);
      }
      setDialogOpen(false);
      await load(page, search, muscleFilter, equipmentFilter);
    } catch {
      setGlobalError(
        editing ? 'Failed to update exercise template' : 'Failed to create exercise template',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteAdminExerciseTemplate(token, deleteTarget.id);
      setDeleteTarget(null);
      await load(page, search, muscleFilter, equipmentFilter);
    } catch {
      setGlobalError('Failed to delete exercise template');
    } finally {
      setDeleting(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!uploadTarget || !e.target.files?.[0]) return;
    const file = e.target.files[0];
    setUploading(true);
    try {
      const result = await uploadAdminExerciseImage(token, uploadTarget.id, file);
      setTemplates((prev) =>
        prev.map((t) => (t.id === uploadTarget.id ? { ...t, image_url: result.image_url } : t)),
      );
    } catch {
      setGlobalError('Failed to upload image');
    } finally {
      setUploading(false);
      setUploadTarget(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const triggerImageUpload = (t: AdminExerciseTemplate) => {
    setUploadTarget(t);
    fileInputRef.current?.click();
  };

  const muscleOptions = Object.values(MuscleGroup);
  const equipmentOptions = Object.values(Equipment);
  const activeFilters = (muscleFilter !== 'all' ? 1 : 0) + (equipmentFilter !== 'all' ? 1 : 0);

  return (
    <>
      <Card className="rounded-xl bg-card border border-border/60 shadow-none">
        <CardHeader>
          <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <CardTitle className="text-[15px] font-medium">Exercise Templates</CardTitle>
              <CardDescription>
                Manage system exercise templates visible to all trainers.
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-48">
                {searchInput !== search ? (
                  <Loader2 className="text-muted-foreground absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin" />
                ) : (
                  <Search className="text-muted-foreground absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" />
                )}
                <Input
                  value={searchInput}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  placeholder="Search..."
                  className="pl-9 h-9"
                />
              </div>
              <Select value={muscleFilter} onValueChange={handleMuscleFilterChange}>
                <SelectTrigger className="w-36 h-9 text-sm">
                  <SelectValue placeholder="All muscles" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All muscles</SelectItem>
                  {muscleOptions.map((m) => (
                    <SelectItem key={m} value={m} className="capitalize">
                      {m.replace(/_/g, ' ')}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={equipmentFilter} onValueChange={handleEquipmentFilterChange}>
                <SelectTrigger className="w-36 h-9 text-sm">
                  <SelectValue placeholder="All equipment" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All equipment</SelectItem>
                  {equipmentOptions.map((e) => (
                    <SelectItem key={e} value={e} className="capitalize">
                      {e.replace(/_/g, ' ').replace(/-/g, ' ')}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {activeFilters > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-9 rounded-full text-xs text-muted-foreground px-2"
                  onClick={() => {
                    setMuscleFilter('all');
                    setEquipmentFilter('all');
                    setPage(1);
                  }}
                >
                  Clear ({activeFilters})
                </Button>
              )}
              <Button onClick={handleCreate} className="h-9 rounded-full">
                <Plus className="mr-2 h-4 w-4" />
                Create Template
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
                <TableHead className="w-12">Img</TableHead>
                <TableHead>Name (EN / HR)</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Modality</TableHead>
                <TableHead>Muscles</TableHead>
                <TableHead>Equipment</TableHead>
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
              ) : templates.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
                    No exercise templates found.
                  </TableCell>
                </TableRow>
              ) : (
                templates.map((tmpl) => {
                  const missingHrDesc = !tmpl.description_hr?.trim();
                  const missingHrName = !tmpl.name_hr?.trim();
                  return (
                    <TableRow key={tmpl.id}>
                      <TableCell>
                        {tmpl.image_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={tmpl.image_url}
                            alt={tmpl.name_en}
                            className="h-10 w-10 rounded object-cover"
                          />
                        ) : (
                          <div className="h-10 w-10 rounded bg-muted flex items-center justify-center text-muted-foreground text-xs">
                            —
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="min-w-[140px]">
                        <div className="font-normal text-sm">{tmpl.name_en}</div>
                        {missingHrName ? (
                          <Badge
                            variant="outline"
                            className="mt-0.5 border-warning/30 bg-warning/10 text-warning text-[11px] px-1.5 py-0.5"
                          >
                            no HR name
                          </Badge>
                        ) : (
                          <div className="text-muted-foreground text-xs">{tmpl.name_hr}</div>
                        )}
                      </TableCell>
                      <TableCell className="min-w-[200px] max-w-[260px]">
                        <div className="text-xs text-foreground leading-snug">
                          {tmpl.description_en ? (
                            truncate(tmpl.description_en, DESC_MAX)
                          ) : (
                            <span className="text-muted-foreground italic">—</span>
                          )}
                        </div>
                        {missingHrDesc ? (
                          <Badge
                            variant="outline"
                            className="mt-1 border-warning/30 bg-warning/10 text-warning text-[11px] px-1.5 py-0.5"
                          >
                            no HR desc
                          </Badge>
                        ) : (
                          <div className="text-xs text-muted-foreground leading-snug mt-0.5">
                            {truncate(tmpl.description_hr, DESC_MAX)}
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="text-xs whitespace-nowrap">
                          {MODALITY_LABELS[tmpl.modality] ?? tmpl.modality}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs min-w-[120px]">
                        <div className="flex flex-wrap gap-1">
                          {tmpl.primary_muscle_groups.map((m) => (
                            <Badge
                              key={m}
                              variant="outline"
                              className="text-[11px] px-1.5 py-0.5 capitalize"
                            >
                              {m}
                            </Badge>
                          ))}
                          {tmpl.secondary_muscle_groups.length > 0 && (
                            <Badge
                              variant="outline"
                              className="text-[11px] px-1.5 py-0.5 text-muted-foreground capitalize"
                            >
                              +{tmpl.secondary_muscle_groups.join(', ')}
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs min-w-[100px]">
                        <div className="flex flex-wrap gap-1">
                          {tmpl.equipments.map((e) => (
                            <Badge
                              key={e}
                              variant="outline"
                              className="text-[11px] px-1.5 py-0.5 capitalize"
                            >
                              {e.replace(/_/g, ' ').replace(/-/g, ' ')}
                            </Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => triggerImageUpload(tmpl)}
                            disabled={uploading && uploadTarget?.id === tmpl.id}
                            title="Upload image"
                          >
                            {uploading && uploadTarget?.id === tmpl.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <ImagePlus className="h-4 w-4" />
                            )}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => handleEdit(tmpl)}
                            title="Edit"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive hover:text-destructive"
                            onClick={() => setDeleteTarget(tmpl)}
                            title="Delete"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
          <PaginationControls page={page} totalPages={totalPages} onPageChange={setPage} />
        </CardContent>
      </Card>

      {/* Hidden file input for image upload */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleImageUpload}
      />

      {/* Create / Edit dialog */}
      <ExerciseFormDialog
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
            <DialogTitle>Delete Exercise Template</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete &quot;{deleteTarget?.name_en}&quot;? This action
              cannot be undone.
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
