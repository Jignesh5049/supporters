import { useState } from 'react';
import { messageForError, uploadsApi } from '../../lib/api';
import { showToast } from '../../stores/toast-store';
import { useUpdateBusinessMutation } from '../business/hooks';
import { pickCroppedImage } from '../hub/image-picker';

export type ProfileImageKind = 'logo' | 'cover';

/**
 * Picks a photo, uploads it (purpose `avatar` for the logo, `cover`) and attaches it to the
 * owner's business with PATCH /v1/me/business.
 */
export function useProfileImageUpdate() {
  const update = useUpdateBusinessMutation();
  const [uploading, setUploading] = useState<ProfileImageKind | null>(null);

  const pick = async (kind: ProfileImageKind) => {
    const picked = await pickCroppedImage(kind === 'logo' ? [1, 1] : [16, 9]);
    if (!picked.ok) {
      showToast('Allow photo access in Settings to choose a picture.', 'error');
      return;
    }
    const image = picked.media[0];
    if (!image) return;
    setUploading(kind);
    try {
      const upload = await uploadsApi.uploadFile(
        image.uri,
        image.contentType,
        kind === 'logo' ? 'avatar' : 'cover',
      );
      await update.mutateAsync(
        kind === 'logo' ? { logoMediaId: upload.id } : { coverMediaId: upload.id },
      );
      showToast(kind === 'logo' ? 'Profile photo updated' : 'Cover photo updated');
    } catch (error) {
      showToast(messageForError(error), 'error');
    } finally {
      setUploading(null);
    }
  };

  return { pick, uploading };
}
