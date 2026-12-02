'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import CalendarDashboard from './CalendarDashboard';
import { loadBusyTimes } from '../calendar-api';
import type { NewAssignment, UpcomingAssignment } from '../types';
import {
  createAssignment,
  deleteAssignment,
  loadAssignments,
  UnauthorizedError,
} from '../assignments-api';

interface ConnectedDashboardProps {
  userName?: string;
  // Runs when the user isn't signed in. Goes to the login page by default.
  onUnauthorized?: () => void;
}

type LoadStatus = 'loading' | 'ready' | 'error';

export default function ConnectedDashboard({ userName, onUnauthorized }: ConnectedDashboardProps) {
  const router = useRouter();
  const [status, setStatus] = useState<LoadStatus>('loading');
  const [assignments, setAssignments] = useState<UpcomingAssignment[]>([]);

  // Sends the user to the login page.
  function handleUnauthorized() {
    if (onUnauthorized) {
      onUnauthorized();
    } else {
      router.push('/login');
    }
  }

  // Loads the user's assignments when the page opens.
  useEffect(() => {
    loadAssignments()
      .then((loaded) => {
        setAssignments(loaded);
        setStatus('ready');
      })
      .catch((error: unknown) => {
        if (error instanceof UnauthorizedError) {
          handleUnauthorized();
        } else {
          setStatus('error');
        }
      });
    // Only load once, not on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Saves a new assignment. If it fails, the form shows an error.
  async function handleCreate(assignment: NewAssignment) {
    try {
      return await createAssignment(assignment);
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        handleUnauthorized();
      }
      throw error;
    }
  }

  // Deletes an assignment. If it fails, the delete dialog shows an error.
  async function handleDelete(id: UpcomingAssignment['id']) {
    try {
      await deleteAssignment(id);
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        handleUnauthorized();
      }
      throw error;
    }
  }

  // Shows the dashboard only after the assignments have loaded.
  if (status === 'loading') {
    return <p className="dashboard-status">Loading assignments…</p>;
  }

  if (status === 'error') {
    return (
      <p role="alert" className="form-error">
        Couldn&apos;t load your assignments. Please refresh and try again.
      </p>
    );
  }

  return (
    <CalendarDashboard
      userName={userName}
      initialAssignments={assignments}
      onCreateAssignment={handleCreate}
      onDeleteAssignment={handleDelete}
      loadBusyTimes={loadBusyTimes}
    />
  );
}
