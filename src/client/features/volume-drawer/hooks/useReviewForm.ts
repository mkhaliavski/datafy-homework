import { zodResolver } from '@hookform/resolvers/zod';
import { type SubmitEvent, useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { ALREADY_REVIEWED } from '@shared/api/apiError';
import { REVIEW_NOTE_MAX_LENGTH, type SaveReviewBody, saveReviewSchema } from '@shared/api/saveReview';
import { useSaveReview } from '@/dal/useSaveReview';
import { isVolumeNotFound } from '@/dal/useVolumeDetails';
import { ApiError } from '@/libs/dal/request';
import { showToast } from '@/libs/toasts/toast';

type ReviewFormOptions = {
  volumeId: string | null;
  isOpen: boolean;
  onSaved: () => void;
};

/**
 * The typed note and its saving. Use it above everything that can fail or crash, so that the note
 * outlives the form on screen.
 */
export function useReviewForm({ volumeId, isOpen, onSaved }: ReviewFormOptions) {
  const { t } = useTranslation();
  const { mutateAsync, isPending } = useSaveReview();
  // `isPending` arrives with the next render, which a quick second press can precede.
  const isSending = useRef(false);
  const { control, register, handleSubmit, reset } = useForm<SaveReviewBody>({
    mode: 'onTouched',
    resolver: zodResolver(saveReviewSchema),
    defaultValues: { reviewNote: '' },
  });

  // At opening rather than at closing: the drawer must not change while it slides out.
  useEffect(() => {
    if (isOpen) reset();
  }, [isOpen, reset]);

  /** The text for a note that the shared rule rejects, by the code of the problem. */
  function getNoteError(code: string | undefined): string {
    return code === 'too_big'
      ? t('volumeDrawer.review.tooLong', { limit: REVIEW_NOTE_MAX_LENGTH })
      : t('volumeDrawer.review.required');
  }

  function getSaveError(error: unknown): string {
    if (error instanceof ApiError) {
      if (isVolumeNotFound(error)) return t('volumeDrawer.notFound');
      if (error.code === ALREADY_REVIEWED) return t('volumeDrawer.review.alreadyReviewed');
      if (error.path[0] === 'reviewNote') return getNoteError(error.code);
    }
    return t('volumeDrawer.review.saveError');
  }

  async function save(body: SaveReviewBody) {
    if (volumeId === null || isSending.current) return;
    isSending.current = true;
    try {
      await mutateAsync({ volumeId, body });
      showToast('success', t('volumeDrawer.review.saved'));
      onSaved();
    } catch (error) {
      showToast('error', getSaveError(error));
    } finally {
      isSending.current = false;
    }
  }

  function submit(event: SubmitEvent<HTMLFormElement>) {
    void handleSubmit(save)(event);
  }

  return { control, register, submit, isSaving: isPending, getNoteError };
}

export type ReviewFormState = ReturnType<typeof useReviewForm>;
