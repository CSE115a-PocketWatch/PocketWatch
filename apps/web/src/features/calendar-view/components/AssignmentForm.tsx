'use client';

import { useId, useState, type SubmitEvent } from 'react';
import type { NewAssignment } from '../types';

interface AssignmentFormProps {
  // May return a promise. If it rejects, the form shows an error and stays open.
  onSubmit: (assignment: NewAssignment) => Promise<void> | void;
  onCancel: () => void;
  // Fills in the fields when editing an existing assignment.
  initialValues?: NewAssignment;
  submitLabel?: string;
}

const DEFAULT_DUE_TIME = '23:59';
const SAVE_ERROR = "Couldn't save changes. Please try again.";

// Throw this from onSubmit to show its message instead of the default save error.
export class AssignmentFormError extends Error {}

function padTwoDigits(value: number): string {
  return String(value).padStart(2, '0');
}

// Date and time inputs need local "YYYY-MM-DD" and "HH:MM" strings.
function toDateInputValue(date: Date): string {
  return `${date.getFullYear()}-${padTwoDigits(date.getMonth() + 1)}-${padTwoDigits(date.getDate())}`;
}

function toTimeInputValue(date: Date): string {
  return `${padTwoDigits(date.getHours())}:${padTwoDigits(date.getMinutes())}`;
}

export default function AssignmentForm({
  onSubmit,
  onCancel,
  initialValues,
  submitLabel = 'Generate work sessions',
}: AssignmentFormProps) {
  const initialDeadline = initialValues ? new Date(initialValues.deadline) : null;

  const [title, setTitle] = useState(initialValues?.title ?? '');
  const [dueTime, setDueTime] = useState(
    initialDeadline ? toTimeInputValue(initialDeadline) : DEFAULT_DUE_TIME,
  );
  const [dueDate, setDueDate] = useState(
    initialDeadline ? toDateInputValue(initialDeadline) : '',
  );
  const [estimatedMinutes, setEstimatedMinutes] = useState(
    initialValues ? String(initialValues.estimatedMinutes) : '',
  );
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const dueLabelId = useId();
  const estimateId = useId();

  function getValidationError(): string {
    if (title.trim() === '') {
      return 'Assignment name is required.';
    }

    // A date and time without an offset are read in the browser's time zone.
    const deadline = new Date(`${dueDate}T${dueTime}`);

    if (!dueDate || !dueTime || Number.isNaN(deadline.getTime())) {
      return 'Due date and time are required.';
    }

    if (deadline.getTime() <= Date.now()) {
      return 'Due date must be in the future.';
    }

    const minutes = Number(estimatedMinutes);

    if (estimatedMinutes.trim() === '' || !Number.isInteger(minutes) || minutes <= 0) {
      return 'Estimated time must be a positive whole number of minutes.';
    }

    return '';
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    const validationError = getValidationError();

    if (validationError) {
      setError(validationError);
      return;
    }

    setIsSaving(true);

    try {
      // On success the parent closes the dialog, which removes this form.
      await onSubmit({
        title: title.trim(),
        deadline: new Date(`${dueDate}T${dueTime}`).toISOString(),
        estimatedMinutes: Number(estimatedMinutes),
      });
    } catch (submitError) {
      setError(submitError instanceof AssignmentFormError ? submitError.message : SAVE_ERROR);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form
      className="assignment-form"
      onSubmit={handleSubmit}
      onKeyDown={(event) => {
        // Don't let Escape close the dialog while saving; the result would arrive
        // after the student thought they had cancelled.
        if (isSaving && event.key === 'Escape') {
          event.stopPropagation();
        }
      }}
      noValidate
    >
      <input
        className="assignment-name-input"
        type="text"
        aria-label="Assignment name"
        placeholder="Assignment name here..."
        value={title}
        onChange={(event) => {
          setTitle(event.target.value);
          setError('');
        }}
        autoFocus
      />

      <div className="assignment-form-row" role="group" aria-labelledby={dueLabelId}>
        <span id={dueLabelId} className="assignment-form-label assignment-form-label-caps">
          Due date:
        </span>

        <div className="assignment-form-fields">
          <input
            type="time"
            aria-label="Due time"
            value={dueTime}
            onChange={(event) => {
              setDueTime(event.target.value);
              setError('');
            }}
          />

          <input
            type="date"
            aria-label="Due date"
            value={dueDate}
            onChange={(event) => {
              setDueDate(event.target.value);
              setError('');
            }}
          />
        </div>
      </div>

      <div className="assignment-form-row">
        <label htmlFor={estimateId} className="assignment-form-label">
          Estimated Time to Complete:
        </label>

        <div className="assignment-form-fields">
          <span className="assignment-estimate-field">
            <input
              id={estimateId}
              type="number"
              min="1"
              step="1"
              aria-label="Estimated time to complete (minutes)"
              value={estimatedMinutes}
              onChange={(event) => {
                setEstimatedMinutes(event.target.value);
                setError('');
              }}
            />
            <span aria-hidden="true">min</span>
          </span>
        </div>
      </div>

      {error && (
        <p role="alert" className="assignment-form-error">
          {error}
        </p>
      )}

      <div className="assignment-form-actions">
        <button
          type="button"
          className="button-secondary"
          onClick={onCancel}
          disabled={isSaving}
        >
          Cancel
        </button>

        <button type="submit" className="button-primary" disabled={isSaving}>
          {submitLabel}
        </button>
      </div>
    </form>
  );
}
