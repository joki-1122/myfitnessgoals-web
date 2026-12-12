'use client';

import { useState, useRef, useEffect } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { ImagePlus, Trash2, Loader2, ImageIcon } from 'lucide-react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { getProfile, uploadCoverImage, deleteProfileAsset } from '@/lib/services';
import { getToastErrorMessage } from '@/lib/errorHandler';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { SectionHeader } from './section-header';
import type { TrainerAsset } from '@/models/trainer';

export function CoverPhotoUpload() {
  const locale = useLocale();
  const t = useTranslations('Portfolio');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [coverImage, setCoverImage] = useState<TrainerAsset | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  // Load the trainer's account assets to find an existing cover image.
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const response = await getProfile(locale);
        if (!active) return;
        const asset = response.data.assets?.find((a: TrainerAsset) => a.type === 'cover_image');
        if (asset) setCoverImage(asset);
      } catch (error) {
        console.error('Failed to load cover photo:', error);
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [locale]);

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const validTypes = ['image/jpeg', 'image/jpg', 'image/png'];
    if (!validTypes.includes(file.type)) {
      toast.error(t('cover_invalid_type'));
      return;
    }

    // Max 5MB, matching the profile picture limit.
    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      toast.error(t('cover_too_large'));
      return;
    }

    setIsUploading(true);
    try {
      const response = await uploadCoverImage(file, locale);
      setCoverImage(response.data);
      toast.success(t('cover_updated'));
    } catch (error) {
      toast.error(getToastErrorMessage(error));
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDelete = async () => {
    if (!coverImage) return;

    setIsDeleting(true);
    try {
      await deleteProfileAsset(coverImage.id, locale);
      setCoverImage(null);
      toast.success(t('cover_removed'));
    } catch (error) {
      toast.error(getToastErrorMessage(error));
    } finally {
      setIsDeleting(false);
      setShowDeleteDialog(false);
    }
  };

  const triggerFileSelect = () => fileInputRef.current?.click();

  return (
    <div className="rounded-xl bg-card border border-border/60 p-6 space-y-4">
      <SectionHeader
        icon={<ImageIcon className="w-5 h-5" />}
        title={t('Cover Photo')}
        description={t('cover_photo_description')}
      />

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".jpg,.jpeg,.png"
        onChange={handleFileSelect}
        className="hidden"
      />

      {/* Cover preview — 3:1 banner */}
      <div className="relative w-full aspect-[3/1] rounded-xl overflow-hidden bg-gradient-to-br from-primary/20 via-primary/10 to-primary/5 group">
        {isLoading ? (
          <div className="absolute inset-0 bg-muted animate-pulse" />
        ) : coverImage ? (
          <Image
            src={coverImage.url}
            alt={t('Cover Photo')}
            fill
            sizes="(max-width: 1024px) 100vw, 768px"
            className="object-cover"
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-muted-foreground">
            <ImageIcon className="w-8 h-8" />
            <p className="text-sm">{t('cover_empty')}</p>
          </div>
        )}

        {/* Upload overlay */}
        {!isLoading && (
          <button
            type="button"
            onClick={triggerFileSelect}
            disabled={isUploading}
            className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity flex items-center justify-center cursor-pointer"
            aria-label={coverImage ? t('cover_change') : t('cover_upload')}
          >
            {isUploading ? (
              <Loader2 className="w-7 h-7 text-white animate-spin" />
            ) : (
              <ImagePlus className="w-7 h-7 text-white" />
            )}
          </button>
        )}
      </div>

      {/* Actions */}
      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="rounded-full"
          onClick={triggerFileSelect}
          disabled={isUploading || isLoading}
        >
          {isUploading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              {t('cover_uploading')}
            </>
          ) : (
            <>
              <ImagePlus className="w-4 h-4 mr-2" />
              {coverImage ? t('cover_change') : t('cover_upload')}
            </>
          )}
        </Button>
        {coverImage && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setShowDeleteDialog(true)}
            disabled={isDeleting}
            className="text-destructive hover:text-destructive hover:bg-destructive/10"
          >
            {isDeleting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Trash2 className="w-4 h-4" />
            )}
          </Button>
        )}
      </div>

      {/* Delete confirmation */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('cover_remove_title')}</AlertDialogTitle>
            <AlertDialogDescription>{t('cover_remove_description')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('Cancel')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                t('cover_remove_confirm')
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
