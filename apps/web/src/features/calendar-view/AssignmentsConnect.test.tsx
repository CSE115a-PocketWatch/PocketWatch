import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ConnectedDashboard from './components/ConnectedDashboard';
import { createAssignment } from './assignments-api';

// A fake fetch response, so no real API is called.
function fakeResponse(body: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  };
}

// Shaped like what the assignments API returns.
const savedAssignment = {
  id: 'a1',
  title: 'Homework 1',
  description: null,
  deadline: '2030-12-10T07:59:00.000Z',
  estimatedMinutes: 120,
  priority: 'medium',
  status: 'todo',
};

function mockFetch(...responses: ReturnType<typeof fakeResponse>[]) {
  const queued = [...responses];
  const fetchMock = vi.fn<
    (url: string, options?: RequestInit) => Promise<ReturnType<typeof fakeResponse> | undefined>
  >(async (url) => {
    // The dashboard also loads Google Calendar busy times (calendar-busy-ui-1).
    if (url.startsWith('/api/calendar/busy')) {
      return fakeResponse({ timeZone: 'UTC', busy: [] });
    }
    return queued.shift();
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

async function openDeleteDialog() {
  fireEvent.click(await screen.findByRole('button', { name: 'Delete Homework 1' }));
  return screen.getByRole('alertdialog');
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('assignments-connect-1: load, add, and delete assignments through the API', () => {
  it("assignments-connect-1 loads the signed-in user's assignments from the API", async () => {
    const fetchMock = mockFetch(fakeResponse([savedAssignment]));
    render(<ConnectedDashboard />);

    expect(await screen.findByText('Homework 1')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith('/api/assignments', {
      credentials: 'include',
      cache: 'no-store',
    });
  });

  it('assignments-connect-1 shows a loading message while loading', () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));
    render(<ConnectedDashboard />);

    expect(screen.getByText('Loading assignments…')).toBeInTheDocument();
  });

  it('assignments-connect-1 shows an error if loading fails', async () => {
    mockFetch(fakeResponse({ message: 'error' }, 500));
    render(<ConnectedDashboard />);

    expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't load your assignments");
  });

  it('assignments-connect-1 adding sends POST and returns the saved assignment', async () => {
    const fetchMock = mockFetch(fakeResponse(savedAssignment, 201));

    const saved = await createAssignment({
      title: 'Homework 1',
      deadline: '2030-12-10T07:59:00.000Z',
      estimatedMinutes: 120,
    });

    expect(saved).toEqual({
      id: 'a1',
      title: 'Homework 1',
      deadline: '2030-12-10T07:59:00.000Z',
      estimatedMinutes: 120,
    });

    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/assignments');
    expect(options.method).toBe('POST');
    expect(options.credentials).toBe('include');
    expect(JSON.parse(options.body as string)).toEqual({
      title: 'Homework 1',
      deadline: '2030-12-10T07:59:00.000Z',
      estimatedMinutes: 120,
    });
  });

  it('assignments-connect-1 confirming delete sends DELETE and removes the assignment', async () => {
    const fetchMock = mockFetch(
      fakeResponse([savedAssignment]),
      fakeResponse(undefined, 204),
      fakeResponse([]),
    );
    render(<ConnectedDashboard />);

    const dialog = await openDeleteDialog();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));

    await waitFor(() => expect(screen.queryByText('Homework 1')).not.toBeInTheDocument());
    expect(fetchMock).toHaveBeenNthCalledWith(2, '/api/assignments/a1', {
      method: 'DELETE',
      credentials: 'include',
    });
    expect(fetchMock).toHaveBeenLastCalledWith('/api/assignments', {
      credentials: 'include',
      cache: 'no-store',
    });
  });

  it('assignments-connect-1 shows an error and keeps the assignment when delete fails', async () => {
    mockFetch(fakeResponse([savedAssignment]), fakeResponse({ message: 'error' }, 500));
    render(<ConnectedDashboard />);

    const dialog = await openDeleteDialog();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent("Couldn't delete");
    expect(screen.getByText('Homework 1')).toBeInTheDocument();
  });

  it('assignments-connect-1 sends the user to sign in on a 401 while loading', async () => {
    mockFetch(fakeResponse({ message: 'Unauthorized' }, 401));
    const onUnauthorized = vi.fn();
    render(<ConnectedDashboard onUnauthorized={onUnauthorized} />);

    await waitFor(() => expect(onUnauthorized).toHaveBeenCalledTimes(1));
  });

  it('assignments-connect-1 sends the user to sign in on a 401 while deleting', async () => {
    mockFetch(fakeResponse([savedAssignment]), fakeResponse({ message: 'Unauthorized' }, 401));
    const onUnauthorized = vi.fn();
    render(<ConnectedDashboard onUnauthorized={onUnauthorized} />);

    const dialog = await openDeleteDialog();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));

    await waitFor(() => expect(onUnauthorized).toHaveBeenCalledTimes(1));
  });
});
