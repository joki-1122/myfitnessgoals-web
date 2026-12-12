'use server';

import { revalidatePath } from 'next/cache';
import { localePrefix } from '@/lib/locale-path';

export async function revalidateTrainerGallery(slug: string) {
  for (const locale of ['en', 'hr']) {
    revalidatePath(`${localePrefix(locale)}/trainers/${slug}`);
  }
}
