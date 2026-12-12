'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { GripVertical, Images, Loader2, PlayCircle, Plus, Trash2, Upload } from 'lucide-react';
import Image from 'next/image';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  arrayMove,
  rectSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { VisuallyHidden } from '@radix-ui/react-visually-hidden';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

import {
  getTrainerGallery,
  uploadGalleryAsset,
  deleteGalleryAsset,
  reorderGalleryAssets,
} from '@/lib/services';
import { revalidateTrainerGallery } from '@/app/actions/gallery';
import { getToastErrorMessage, getErrorCode } from '@/lib/errorHandler';
import { GALLERY_LIMITS, type TrainerGalleryAssetManage } from '@/models/portfolio';
import { SectionHeader } from './section-header';

// ─── Pending upload (before hitting the server) ───────────────────────────────

interface PendingUpload {
  id: string;
  file: File;
  previewUrl: string;
  progress: number;
}

// ─── Caption entry (validated file awaiting caption input) ────────────────────

interface CaptionEntry {
  file: File;
  previewUrl: string;
  caption: string;
}

// ─── Caption dialog ───────────────────────────────────────────────────────────

function CaptionDialog({
  entries,
  onConfirm,
  onCancel,
}: {
  entries: CaptionEntry[];
  onConfirm: (entries: CaptionEntry[]) => void;
  onCancel: () => void;
}) {
  const t = useTranslations('Portfolio');
  const [captions, setCaptions] = useState(() => entries.map(() => ''));

  const setCaption = (i: number, value: string) =>
    setCaptions((prev) => prev.map((c, j) => (j === i ? value : c)));

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onCancel();
      }}
    >
      <DialogContent className="max-w-lg">
        <DialogTitle>{t('gallery_caption_dialog_title')}</DialogTitle>
        <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1 py-2">
          {entries.map((entry, i) => (
            <div key={i} className="flex gap-3 items-center">
              <div className="relative w-14 h-14 rounded-lg bg-muted flex-shrink-0 overflow-hidden">
                {entry.previewUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={entry.previewUrl} alt="" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Upload className="h-5 w-5 text-muted-foreground" />
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate text-foreground mb-1.5">
                  {entry.file.name}
                </p>
                <Input
                  placeholder={t('gallery_caption_placeholder')}
                  value={captions[i]}
                  onChange={(e) => setCaption(i, e.target.value)}
                  maxLength={200}
                  className="h-8 text-sm"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      onConfirm(entries.map((en, j) => ({ ...en, caption: captions[j] })));
                    }
                  }}
                />
              </div>
            </div>
          ))}
        </div>
        <div className="flex gap-2 justify-end pt-2">
          <Button type="button" variant="outline" onClick={onCancel}>
            {t('Cancel')}
          </Button>
          <Button
            type="button"
            onClick={() => onConfirm(entries.map((en, i) => ({ ...en, caption: captions[i] })))}
          >
            {t('gallery_upload_confirm')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─── Sortable gallery item ────────────────────────────────────────────────────

function SortableGalleryItem({
  asset,
  onDelete,
  disabled,
}: {
  asset: TrainerGalleryAssetManage;
  onDelete: (id: string) => void;
  disabled: boolean;
}) {
  const t = useTranslations('Portfolio');
  const [videoOpen, setVideoOpen] = useState(false);

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: asset.id,
    disabled,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 10 : undefined,
  };

  return (
    <>
      <div
        ref={setNodeRef}
        style={style}
        className="relative rounded-xl border border-border bg-card overflow-hidden group"
      >
        {/* Media preview */}
        <div className="relative aspect-square bg-muted">
          {asset.type === 'image' ? (
            <Image
              src={asset.url}
              alt={asset.caption ?? ''}
              fill
              sizes="(max-width: 640px) 50vw, 33vw"
              className="object-cover"
            />
          ) : (
            <>
              <video
                src={asset.url}
                className="w-full h-full object-cover"
                muted
                playsInline
                preload="metadata"
              />
              <button
                type="button"
                onClick={() => setVideoOpen(true)}
                className="absolute inset-0 flex items-center justify-center bg-black/25 hover:bg-black/35 transition-colors"
                aria-label={t('gallery_play_video')}
              >
                <PlayCircle className="h-10 w-10 text-white drop-shadow-lg" />
              </button>
            </>
          )}

          {/* Drag handle */}
          <div
            {...attributes}
            {...listeners}
            className="absolute top-1.5 left-1.5 p-1 rounded-md bg-background/70 opacity-0 group-hover:opacity-100 transition-opacity cursor-grab active:cursor-grabbing touch-none z-10"
            aria-label={t('gallery_drag_handle')}
          >
            <GripVertical className="h-4 w-4 text-foreground" />
          </div>

          {/* Delete button */}
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute top-1.5 right-1.5 h-7 w-7 bg-background/70 opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive hover:bg-destructive/10 z-10"
                disabled={disabled}
                aria-label={t('gallery_delete_asset')}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{t('gallery_delete_title')}</AlertDialogTitle>
                <AlertDialogDescription>{t('gallery_delete_description')}</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t('Cancel')}</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => onDelete(asset.id)}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
                  {t('gallery_delete_confirm')}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>

        {/* Caption */}
        {asset.caption && (
          <div className="px-2.5 py-1.5 border-t border-border">
            <p className="text-xs text-muted-foreground truncate">{asset.caption}</p>
          </div>
        )}
      </div>

      {asset.type === 'video' && (
        <Dialog open={videoOpen} onOpenChange={setVideoOpen}>
          <DialogContent className="max-w-2xl p-0 overflow-hidden bg-black border-0">
            <VisuallyHidden>
              <DialogTitle>{t('gallery_play_video')}</DialogTitle>
            </VisuallyHidden>
            <video src={asset.url} className="w-full max-h-[80vh]" controls autoPlay playsInline />
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}

// ─── Pending upload tile ───────────────────────────────────────────────────────

function PendingTile({ upload }: { upload: PendingUpload }) {
  const t = useTranslations('Portfolio');
  const isVideo = upload.file.type.startsWith('video/');

  return (
    <div className="relative rounded-xl border border-dashed border-primary/40 bg-muted/30 overflow-hidden">
      <div className="relative aspect-square bg-muted/50">
        {isVideo ? (
          <div className="w-full h-full flex items-center justify-center">
            <Upload className="h-8 w-8 text-muted-foreground/50" />
          </div>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={upload.previewUrl} alt="" className="w-full h-full object-cover opacity-50" />
        )}
        <div className="absolute inset-0 flex flex-col items-center justify-end p-3">
          <Progress value={upload.progress} className="h-1.5 w-full" />
          <p className="mt-1 text-xs text-muted-foreground">
            {upload.progress}% {t('gallery_uploading')}
          </p>
        </div>
      </div>
    </div>
  );
}

// ─── Gallery card ─────────────────────────────────────────────────────────────

export default function GalleryCard({
  onCountChange,
  slug,
}: {
  onCountChange?: (count: number) => void;
  slug?: string;
}) {
  const t = useTranslations('Portfolio');
  const locale = useLocale();

  const [assets, setAssets] = useState<TrainerGalleryAssetManage[]>([]);
  const [loading, setLoading] = useState(true);
  const [pendingUploads, setPendingUploads] = useState<PendingUpload[]>([]);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [captionEntries, setCaptionEntries] = useState<CaptionEntry[]>([]);
  const [captionDialogOpen, setCaptionDialogOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await getTrainerGallery(locale);
        if (!active) return;
        const sorted = [...res.data].sort((a, b) => a.sort_order - b.sort_order);
        setAssets(sorted);
      } catch {
        // gallery may be empty on first load — no toast needed
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [locale]);

  useEffect(() => {
    if (!loading) onCountChange?.(assets.length);
  }, [assets.length, loading, onCountChange]);

  const atLimit = assets.length + pendingUploads.length >= GALLERY_LIMITS.MAX_ASSETS;

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(e.target.files ?? []);
      e.target.value = '';
      if (!files.length) return;

      const allowed = Math.max(
        0,
        GALLERY_LIMITS.MAX_ASSETS - assets.length - pendingUploads.length,
      );
      const toUpload = files.slice(0, allowed);

      if (files.length > allowed) {
        toast.error(t('gallery_limit_reached'));
      }

      const valid: CaptionEntry[] = [];
      for (const file of toUpload) {
        const ALLOWED_TYPES = [
          'image/jpeg',
          'image/png',
          'image/webp',
          'video/mp4',
          'video/quicktime',
        ];
        const isImage = file.type.startsWith('image/');

        if (!ALLOWED_TYPES.includes(file.type)) {
          toast.error(t('gallery_invalid_type'));
          continue;
        }

        const maxBytes = isImage ? GALLERY_LIMITS.IMAGE_MAX_BYTES : GALLERY_LIMITS.VIDEO_MAX_BYTES;
        if (file.size > maxBytes) {
          toast.error(isImage ? t('gallery_image_too_large') : t('gallery_video_too_large'));
          continue;
        }

        valid.push({
          file,
          previewUrl: isImage ? URL.createObjectURL(file) : '',
          caption: '',
        });
      }

      if (valid.length > 0) {
        setCaptionEntries(valid);
        setCaptionDialogOpen(true);
      }
    },
    [assets.length, pendingUploads.length, t],
  );

  const handleUploadWithCaptions = useCallback(
    async (entries: CaptionEntry[]) => {
      setCaptionDialogOpen(false);
      setCaptionEntries([]);

      for (const { file, previewUrl, caption } of entries) {
        const pendingId = `pending-${Date.now()}-${Math.random()}`;

        setPendingUploads((prev) => [...prev, { id: pendingId, file, previewUrl, progress: 0 }]);

        try {
          const res = await uploadGalleryAsset(file, caption.trim() || undefined, locale, (pct) => {
            setPendingUploads((prev) =>
              prev.map((u) => (u.id === pendingId ? { ...u, progress: pct } : u)),
            );
          });
          setAssets((prev) => [...prev, res.data]);
          if (previewUrl) URL.revokeObjectURL(previewUrl);
        } catch (err) {
          const msg =
            getErrorCode(err) === 'invalid_asset_type'
              ? t('gallery_invalid_type')
              : getToastErrorMessage(err);
          toast.error(msg);
          if (previewUrl) URL.revokeObjectURL(previewUrl);
        } finally {
          setPendingUploads((prev) => prev.filter((u) => u.id !== pendingId));
        }
      }
    },
    [locale, t],
  );

  const handleCaptionCancel = useCallback(() => {
    captionEntries.forEach(({ previewUrl }) => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    });
    setCaptionEntries([]);
    setCaptionDialogOpen(false);
  }, [captionEntries]);

  const handleDelete = useCallback(
    async (id: string) => {
      setDeletingId(id);
      try {
        await deleteGalleryAsset(id, locale);
        setAssets((prev) => prev.filter((a) => a.id !== id));
        toast.success(t('gallery_deleted'));
      } catch (err) {
        toast.error(getToastErrorMessage(err));
      } finally {
        setDeletingId(null);
      }
    },
    [locale, t],
  );

  const handleDragEnd = useCallback(
    async (event: DragEndEvent) => {
      const { active, over } = event;
      if (!over || active.id === over.id) return;

      const oldIndex = assets.findIndex((a) => a.id === active.id);
      const newIndex = assets.findIndex((a) => a.id === over.id);
      const reordered = arrayMove(assets, oldIndex, newIndex);
      setAssets(reordered);

      try {
        await reorderGalleryAssets(
          reordered.map((a) => a.id),
          locale,
        );
      } catch (err) {
        toast.error(getToastErrorMessage(err));
        setAssets(assets);
        return;
      }
      if (slug) revalidateTrainerGallery(slug);
    },
    [assets, locale, slug],
  );

  const anyBusy = !!deletingId || pendingUploads.length > 0;

  return (
    <div className="rounded-xl bg-card border border-border/60 p-6 space-y-4">
      <SectionHeader
        icon={<Images className="w-5 h-5" />}
        title={t('Gallery')}
        description={t('gallery_description')}
      />

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="rounded-xl overflow-hidden">
              <Skeleton className="aspect-square w-full" />
              <div className="p-2 space-y-1.5">
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-2/3" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <>
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext items={assets.map((a) => a.id)} strategy={rectSortingStrategy}>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {assets.map((asset) => (
                  <SortableGalleryItem
                    key={asset.id}
                    asset={asset}
                    onDelete={handleDelete}
                    disabled={anyBusy}
                  />
                ))}
                {pendingUploads.map((u) => (
                  <PendingTile key={u.id} upload={u} />
                ))}
              </div>
            </SortableContext>
          </DndContext>

          {assets.length === 0 && pendingUploads.length === 0 && (
            <div className="flex flex-col items-center gap-2 py-8 text-center">
              <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center">
                <Images className="h-4 w-4 text-muted-foreground" />
              </div>
              <p className="text-sm font-medium text-foreground">{t('gallery_empty')}</p>
            </div>
          )}

          <div className="flex items-center justify-between pt-1">
            <p className="text-xs text-muted-foreground">
              {assets.length}/{GALLERY_LIMITS.MAX_ASSETS} {t('gallery_assets_count')}
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-full"
              disabled={atLimit || pendingUploads.length > 0}
              onClick={() => fileInputRef.current?.click()}
            >
              {pendingUploads.length > 0 ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Plus className="mr-2 h-4 w-4" />
              )}
              {t('gallery_add_button')}
            </Button>
          </div>

          {atLimit && (
            <p className="text-xs text-amber-600 dark:text-amber-400">
              {t('gallery_limit_reached')}
            </p>
          )}
        </>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime"
        multiple
        className="sr-only"
        onChange={handleFileChange}
        aria-hidden
      />

      {captionDialogOpen && (
        <CaptionDialog
          entries={captionEntries}
          onConfirm={handleUploadWithCaptions}
          onCancel={handleCaptionCancel}
        />
      )}
    </div>
  );
}
