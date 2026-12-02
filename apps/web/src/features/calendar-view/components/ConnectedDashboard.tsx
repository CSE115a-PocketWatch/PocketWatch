'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import CalendarDashboard from './CalendarDashboard';
import type { NewAssignment, UpcomingAssignment } from '../types';
import {
  createAssignment,
  deleteAssignment,
  loadAssignments,
  UnauthorizedError as AssignmentUnauthorizedError,
  updateAssignment,
} from '../assignments-api';
import {
  generateStudyPlan,
  type GeneratedPlan,
} from '../schedule-api';

export type DashboardView = 'dashboard' | 'assignments' | 'calendar';

interface ConnectedDashboardProps {
  userName?: string;
  view?: DashboardView;
  onUnauthorized?: () => void;
}

type LoadStatus = 'loading' | 'ready' | 'error';

export default function ConnectedDashboard({
  userName,
  view = 'dashboard',
  onUnauthorized,
}: ConnectedDashboardProps) {
  const router = useRouter();
  const [status, setStatus] = useState<LoadStatus>('loading');
  const [assignments, setAssignments] = useState<UpcomingAssignment[]>([]);

  function handleUnauthorized() {
    if (onUnauthorized) {
      onUnauthorized();
    } else {
      router.push('/login');
    }
  }

  useEffect(() => {
    loadAssignments()
      .then((loaded) => {
        setAssignments(loaded);
        setStatus('ready');
      })
      .catch((error: unknown) => {
        if (error instanceof AssignmentUnauthorizedError) {
          handleUnauthorized();
        } else {
          setStatus('error');
        }
      });
    // Only load once, not on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleCreate(assignment: NewAssignment) {
    try {
      return await createAssignment(assignment);
    } catch (error) {
      if (error instanceof AssignmentUnauthorizedError) {
        handleUnauthorized();
      }
      throw error;
    }
  }

  async function handleUpdate(id: UpcomingAssignment['id'], assignment: NewAssignment) {
    try {
      await updateAssignment(id, assignment);
    } catch (error) {
      if (error instanceof AssignmentUnauthorizedError) {
        handleUnauthorized();
      }
      throw error;
    }
  }

  async function handleDelete(id: UpcomingAssignment['id']) {
    try {
      await deleteAssignment(id);
    } catch (error) {
      if (error instanceof AssignmentUnauthorizedError) {
        handleUnauthorized();
      }
      throw error;
    }
  }

  function handleOpenCalendar() {
    router.push('/calendar');
  }
  function handleGeneratePlan(
    currentAssignments: UpcomingAssignment[],
  ): Promise<GeneratedPlan> {
    return generateStudyPlan(currentAssignments);
  }
  if (status === 'loading') {
    return <p className="dashboard-status">Loading assignments…</p>;
  }

  if (status === 'error') {
    return (
      <p role="alert" className="form-error">
        Couldn't load your assignments. Please refresh and try again.
      </p>
    );
  }

  return (
    <CalendarDashboard
      userName={userName}
      view={view}
      initialAssignments={assignments}
      onCreateAssignment={handleCreate}
      onUpdateAssignment={handleUpdate}
      onDeleteAssignment={handleDelete}
      onGeneratePlan={handleGeneratePlan}
      onOpenCalendar={handleOpenCalendar}
      onUnauthorized={handleUnauthorized}
    />
  );
}
