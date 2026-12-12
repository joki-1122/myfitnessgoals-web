'use client';

import { useState, useRef, useEffect } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Camera, Trash2, Loader2, User } from 'lucide-react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import {
  getProfile,
  getClientProfile,
  uploadProfileImage,
  deleteProfileAsset,
} from '@/lib/services';
import { getToastErrorMessage } from '@/lib/errorHandler';
import { useProfile } from '@/context/profile-context';
import { getAccountType } from '@/lib/account-utils';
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

interface ProfileAsset {
  id: string;
  type: string;
  url: string;
}

export function ProfilePictureUpload() {
  const locale = useLocale();
  const t = useTranslations('Settings');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { firstName, lastName, profileImageUrl, setProfileImageUrl } = useProfile();

  const [profileImage, setProfileImage] = useState<ProfileAsset | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  // Get initials from context
  const initials = `${firstName?.charAt(0) || ''}${lastName?.charAt(0) || ''}`.toUpperCase();

  // Load profile data including assets to get the asset ID for deletion
  useEffect(() => {
    const loadProfile = async () => {
      try {
        const accountType = getAccountType();
        const response =
          accountType === 'athlete' ? await getClientProfile(locale) : await getProfile(locale);
        const userData = response.data;

        // Find profile image in assets
        const profileImageAsset = userData.assets?.find(
          (asset: ProfileAsset) => asset.type === 'profile_image',
        );
        if (profileImageAsset) {
          setProfileImage(profileImageAsset);
        }
      } catch (error) {
        console.error('Failed to load profile:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadProfile();
  }, [locale]);

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png'];
    if (!validTypes.includes(file.type)) {
      toast.error(t('invalid_image_type'));
      return;
    }

    // Validate file size (max 5MB)
    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      toast.error(t('image_too_large'));
      return;
    }

    setIsUploading(true);
    try {
      const response = await uploadProfileImage(file, locale);
      const newAsset = response.data;
      setProfileImage(newAsset);
      setProfileImageUrl(newAsset.url);
      toast.success(t('profile_picture_updated'));
    } catch (error) {
      toast.error(getToastErrorMessage(error));
    } finally {
      setIsUploading(false);
      // Reset input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDelete = async () => {
    if (!profileImage) return;

    setIsDeleting(true);
    try {
      await deleteProfileAsset(profileImage.id, locale);
      setProfileImage(null);
      setProfileImageUrl(null);
      toast.success(t('profile_picture_removed'));
    } catch (error) {
      toast.error(getToastErrorMessage(error));
    } finally {
      setIsDeleting(false);
      setShowDeleteDialog(false);
    }
  };

  const triggerFileSelect = () => {
    fileInputRef.current?.click();
  };

  if (isLoading) {
    return (
      <div className="flex items-center gap-6">
        <div className="w-24 h-24 rounded-full bg-muted animate-pulse" />
        <div className="space-y-2">
          <div className="w-32 h-4 bg-muted animate-pulse rounded" />
          <div className="w-24 h-3 bg-muted animate-pulse rounded" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-6">
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".jpg,.jpeg,.png"
        onChange={handleFileSelect}
        className="hidden"
      />

      {/* Profile Picture Display */}
      <div className="relative group">
        <div className="relative w-24 h-24 rounded-full overflow-hidden bg-primary flex items-center justify-center">
          {profileImageUrl ? (
            <Image src={profileImageUrl} alt="Profile" fill sizes="96px" className="object-cover" />
          ) : (
            <span className="text-2xl font-normal text-primary-foreground">
              {initials || <User className="w-10 h-10" />}
            </span>
          )}
        </div>

        {/* Upload overlay */}
        <button
          onClick={triggerFileSelect}
          disabled={isUploading}
          className="absolute inset-0 rounded-full bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer"
        >
          {isUploading ? (
            <Loader2 className="w-6 h-6 text-primary-foreground animate-spin" />
          ) : (
            <Camera className="w-6 h-6 text-primary-foreground" />
          )}
        </button>
      </div>

      {/* Actions */}
      <div className="space-y-2">
        <h3 className="text-sm font-medium text-foreground">{t('profile_picture')}</h3>
        <p className="text-xs text-muted-foreground">{t('profile_picture_description')}</p>
        <div className="flex gap-2 mt-3">
          <Button
            variant="outline"
            size="sm"
            className="rounded-full"
            onClick={triggerFileSelect}
            disabled={isUploading}
          >
            {isUploading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                {t('uploading')}
              </>
            ) : (
              <>
                <Camera className="w-4 h-4 mr-2" />
                {profileImageUrl ? t('change_picture') : t('upload_picture')}
              </>
            )}
          </Button>
          {profileImageUrl && (
            <Button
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
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('remove_picture_title')}</AlertDialogTitle>
            <AlertDialogDescription>{t('remove_picture_description')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('Cancel')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : t('remove_picture')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
