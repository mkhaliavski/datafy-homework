import { useId, useLayoutEffect, useRef } from 'react';
import { useFormState, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { countNoteCharacters, REVIEW_NOTE_MAX_LENGTH } from '@shared/api/saveReview';
import { Button } from '@/components/base/Button';
import type { ReviewFormState } from '@/features/volume-drawer/hooks/useReviewForm';

export function ReviewForm({ form }: { form: ReviewFormState }) {
  const { control, register, submit, isSaving, getNoteError } = form;
  const { t } = useTranslation();
  const formElement = useRef<HTMLFormElement>(null);
  const id = useId();
  const note = useWatch({ control, name: 'reviewNote' });
  const { errors } = useFormState({ control });
  const error = errors.reviewNote;

  // A refresh can remove the form while it has the focus, which would then be lost to the page. A
  // layout effect is cleaned up while the form is still in the drawer.
  useLayoutEffect(() => {
    const element = formElement.current;
    return () => {
      if (!element?.contains(document.activeElement)) return;
      element.closest<HTMLElement>('[role=dialog]')?.focus({ preventScroll: true });
    };
  }, []);

  return (
    <form ref={formElement} noValidate onSubmit={submit}>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="font-medium">
          {t('volumeDrawer.review.note')}
        </label>
        <span id={`${id}-counter`} className="text-xs text-secondary">
          {t('volumeDrawer.review.counter', {
            length: countNoteCharacters(note),
            limit: REVIEW_NOTE_MAX_LENGTH,
          })}
        </span>
      </div>
      <textarea
        {...register('reviewNote')}
        id={id}
        rows={3}
        // Not disabled, which would take the note out of the form and the focus out of the input.
        readOnly={isSaving}
        aria-invalid={error !== undefined}
        aria-describedby={error ? `${id}-error ${id}-counter` : `${id}-counter`}
        className="block w-full resize-none rounded-control border border-control bg-surface px-3 py-2 wrap-anywhere read-only:bg-page aria-invalid:border-error"
      />
      {error && (
        <p id={`${id}-error`} className="mt-1 text-xs text-error">
          {getNoteError(error.type)}
        </p>
      )}
      <div className="mt-3 flex justify-end">
        <Button type="submit" size="large" isLoading={isSaving}>
          {isSaving ? t('volumeDrawer.review.saving') : t('volumeDrawer.review.save')}
        </Button>
      </div>
    </form>
  );
}
