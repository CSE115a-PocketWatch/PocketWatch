'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import PreferencesForm from './PreferencesForm';
import { DEFAULT_PREFERENCES, type StudentPreferences } from '../types';
import { loadPreferences, savePreferences, UnauthorizedError } from '../preferences-api';

interface ConnectedPreferencesFormProps {
  // What to do when the user isn't signed in. Defaults to going to /login.
  onUnauthorized?: () => void;
}

type LoadStatus = 'loading' | 'ready' | 'error';

export default function ConnectedPreferencesForm({
  onUnauthorized,
}: ConnectedPreferencesFormProps) {
  const router = useRouter();
  const [status, setStatus] = useState<LoadStatus>('loading');
  const [preferences, setPreferences] = useState<StudentPreferences>(DEFAULT_PREFERENCES);
  const [savedMessage, setSavedMessage] = useState('');

  function handleUnauthorized() {
    if (onUnauthorized) {
      onUnauthorized();
    } else {
      router.push('/login');
    }
  }

  // Load the saved preferences once, when the page opens.
  useEffect(() => {
    loadPreferences()
      .then((saved) => {
        setPreferences(saved ?? DEFAULT_PREFERENCES);
        setStatus('ready');
      })
      .catch((error: unknown) => {
        if (error instanceof UnauthorizedError) {
          handleUnauthorized();
        } else {
          setStatus('error');
        }
      });
    // Only load once on open; re-running on every render would refetch forever.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Save through the API. Throwing lets PreferencesForm show its own error message.
  async function handleSave(updated: StudentPreferences) {
    setSavedMessage('');

    try {
      const saved = await savePreferences(updated);
      setPreferences(saved ?? updated);
      setSavedMessage('Preferences saved.');
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        handleUnauthorized();
      }
      throw error;
    }
  }

  if (status === 'loading') {
    return <p>Loading preferences…</p>;
  }

  if (status === 'error') {
    return (
      <p role="alert" className="form-error">
        Couldn&apos;t load your preferences. Please refresh and try again.
      </p>
    );
  }

  return (
    <>
      <PreferencesForm initialPreferences={preferences} onSave={handleSave} />
      {savedMessage && <p role="status">{savedMessage}</p>}
    </>
  );
}
