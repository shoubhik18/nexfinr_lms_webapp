'use client';

import Image from 'next/image';
import { useRef, useState, type ChangeEvent } from 'react';
import { FiImage, FiUpload } from 'react-icons/fi';

import { apiUpload } from '@/lib/apiClient';
import { getApiErrorMessage } from '@/lib/errors';
import { useToast } from '@/hooks/useToast';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import type { Course } from '@/types';

function isValidUrl(value: string): boolean {
  if (!value) return false;
  try {
    const u = new URL(value);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

export interface CourseThumbnailFieldProps {
  courseId?: string;
  thumbnailUrl: string;
  onThumbnailUrlChange: (url: string) => void;
  disabled?: boolean;
}

export function CourseThumbnailField({
  courseId,
  thumbnailUrl,
  onThumbnailUrlChange,
  disabled = false,
}: CourseThumbnailFieldProps) {
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const displayUrl =
    previewUrl ?? (isValidUrl(thumbnailUrl) ? thumbnailUrl : null);

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!courseId) {
      showToast('Save the course first, then upload an image.', 'error');
      return;
    }

    setUploading(true);
    const localPreview = URL.createObjectURL(file);
    setPreviewUrl(localPreview);

    try {
      const res = await apiUpload<Course>(
        `/courses/${courseId}/thumbnail`,
        file,
        'thumbnail',
      );
      if (res.success && res.data?.thumbnailUrl) {
        onThumbnailUrlChange(res.data.thumbnailUrl);
        setPreviewUrl(null);
        showToast('Course image uploaded', 'success');
      } else {
        throw new Error(res.message ?? 'Upload failed');
      }
    } catch (err) {
      setPreviewUrl(null);
      showToast(getApiErrorMessage(err, 'Failed to upload image'), 'error');
    } finally {
      URL.revokeObjectURL(localPreview);
      setUploading(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="block text-sm font-medium text-gray-700">
          Course image
        </label>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="hidden"
          disabled={disabled || uploading || !courseId}
          onChange={handleFileChange}
        />
        <Button
          type="button"
          variant="secondary"
          size="sm"
          loading={uploading}
          disabled={disabled || !courseId}
          onClick={() => fileInputRef.current?.click()}
        >
          <FiUpload className="h-3.5 w-3.5" />
          Upload image
        </Button>
      </div>

      {!courseId ? (
        <p className="text-xs text-gray-500">
          Create the course first, then upload a cover image here.
        </p>
      ) : (
        <p className="text-xs text-gray-500">
          JPEG, PNG, WebP, or GIF up to 5 MB. Shown on the learner dashboard
          and course overview.
        </p>
      )}

      {displayUrl ? (
        <div className="inline-block overflow-hidden rounded-lg border border-gray-200">
          <Image
            src={displayUrl}
            alt="Course thumbnail preview"
            width={320}
            height={180}
            className="h-[180px] w-[320px] object-cover"
            unoptimized
          />
        </div>
      ) : (
        <div className="flex h-[180px] w-full max-w-sm items-center justify-center rounded-lg border border-dashed border-gray-300 bg-gray-50 text-gray-400">
          <div className="text-center">
            <FiImage className="mx-auto h-8 w-8" />
            <p className="mt-2 text-xs">No image yet</p>
          </div>
        </div>
      )}

      <Input
        label="Or paste image URL"
        type="url"
        value={thumbnailUrl}
        onChange={(e) => {
          setPreviewUrl(null);
          onThumbnailUrlChange(e.target.value);
        }}
        placeholder="https://..."
        disabled={disabled || uploading}
        hint="Optional external image URL if you prefer not to upload a file."
      />
    </div>
  );
}
