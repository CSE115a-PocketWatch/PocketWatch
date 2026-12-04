import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ConnectedPreferencesForm from './components/ConnectedPreferencesForm';

// A fake fetch response, so no real API is called.
function fakeResponse(body: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => (body === undefined ? '' : JSON.stringify(body)),
  };
}

const savedPreferences = {
  id: 'pref-1',
  userId: 'user-1',
  dailyStudyLimitMinutes: 120,
  sessionLengthMinutes: 45,
  availableDays: [1, 3],
  startTime: '10:00',
  endTime: '18:00',
};

function mockFetch(...responses: ReturnType<typeof fakeResponse>[]) {
  const fetchMock = vi.fn();
  for (const response of responses) {
    fetchMock.mockResolvedValueOnce(response);
  }
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('preferences-connect-1: load and save Study Preferences', () => {
  it('preferences-connect-1 loads saved preferences into the form', async () => {
    const fetchMock = mockFetch(fakeResponse(savedPreferences));
    render(<ConnectedPreferencesForm />);

    expect(await screen.findByLabelText('Daily study limit')).toHaveValue(120);
    expect(screen.getByLabelText('Study session max length')).toHaveValue(45);
    expect(fetchMock).toHaveBeenCalledWith('/api/preferences', { credentials: 'include' });
  });

  it('preferences-connect-1 uses default preferences when none are saved', async () => {
    mockFetch(fakeResponse(undefined));
    render(<ConnectedPreferencesForm />);

    expect(await screen.findByLabelText('Daily study limit')).toHaveValue(240);
  });

  it('preferences-connect-1 shows a loading message while loading', () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));
    render(<ConnectedPreferencesForm />);

    expect(screen.getByText('Loading preferences…')).toBeInTheDocument();
  });

  it('preferences-connect-1 shows an error if loading fails', async () => {
    mockFetch(fakeResponse({ message: 'error' }, 500));
    render(<ConnectedPreferencesForm />);

    expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't load your preferences");
  });

  it('preferences-connect-1 saving sends PUT with the form values', async () => {
    const fetchMock = mockFetch(fakeResponse(savedPreferences), fakeResponse(savedPreferences));
    render(<ConnectedPreferencesForm />);

    await screen.findByLabelText('Daily study limit');
    fireEvent.click(screen.getByRole('button', { name: 'Save preferences and continue' }));

    expect(await screen.findByText('Preferences saved.')).toBeInTheDocument();

    const [url, options] = fetchMock.mock.calls[1] as [string, RequestInit];
    expect(url).toBe('/api/preferences');
    expect(options.method).toBe('PUT');
    expect(JSON.parse(options.body as string)).toEqual({
      dailyStudyLimitMinutes: 120,
      sessionLengthMinutes: 45,
      availableDays: [1, 3],
      startTime: '10:00',
      endTime: '18:00',
    });
  });

  it('preferences-connect-1 shows an error when saving fails', async () => {
    mockFetch(fakeResponse(savedPreferences), fakeResponse({ message: 'error' }, 500));
    render(<ConnectedPreferencesForm />);

    await screen.findByLabelText('Daily study limit');
    fireEvent.click(screen.getByRole('button', { name: 'Save preferences and continue' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to save preferences');
    expect(screen.queryByText('Preferences saved.')).not.toBeInTheDocument();
  });

  it('preferences-connect-1 sends the user to sign in on a 401 while loading', async () => {
    mockFetch(fakeResponse({ message: 'Unauthorized' }, 401));
    const onUnauthorized = vi.fn();
    render(<ConnectedPreferencesForm onUnauthorized={onUnauthorized} />);

    await waitFor(() => expect(onUnauthorized).toHaveBeenCalledTimes(1));
  });

  it('preferences-connect-1 sends the user to sign in on a 401 while saving', async () => {
    mockFetch(fakeResponse(savedPreferences), fakeResponse({ message: 'Unauthorized' }, 401));
    const onUnauthorized = vi.fn();
    render(<ConnectedPreferencesForm onUnauthorized={onUnauthorized} />);

    await screen.findByLabelText('Daily study limit');
    fireEvent.click(screen.getByRole('button', { name: 'Save preferences and continue' }));

    await waitFor(() => expect(onUnauthorized).toHaveBeenCalledTimes(1));
  });
});
