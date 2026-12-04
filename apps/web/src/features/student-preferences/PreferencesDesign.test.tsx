import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import ConnectedPreferencesForm from './components/ConnectedPreferencesForm';
import PreferencesForm from './components/PreferencesForm';

// Replaces the shared router mock so the tests can see where the page goes.
const { push } = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, replace: vi.fn(), refresh: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => '/profile/preferences',
  useSearchParams: () => new URLSearchParams(),
}));

const SAVED = {
  dailyStudyLimitMinutes: 120,
  sessionLengthMinutes: 45,
  availableDays: [1, 3],
  startTime: '10:00',
  endTime: '18:00',
};

// A fake fetch response, so no real API is called.
function fakeResponse(body: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => (body === undefined ? '' : JSON.stringify(body)),
  };
}

// The first request loads the saved preferences; any later request is the save.
function mockFetch() {
  const fetchMock = vi.fn(async () => fakeResponse(SAVED));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

async function renderConnectedForm() {
  const fetchMock = mockFetch();
  render(<ConnectedPreferencesForm />);
  await screen.findByLabelText('Daily study limit');
  return fetchMock;
}

describe('calendar-confirm-ui-1: Study Preferences page design', () => {
  beforeEach(() => {
    push.mockClear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('calendar-confirm-ui-1 shows the title, durations in minutes, availability times, and Mon-Sun', () => {
    render(<PreferencesForm />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Set Study Preferences' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Daily study limit')).toHaveValue(240);
    expect(screen.getByLabelText('Study session max length')).toHaveValue(60);
    expect(screen.getAllByText('minutes')).toHaveLength(2);
    expect(screen.getByRole('heading', { name: 'Weekly availability' })).toBeInTheDocument();
    expect(screen.getByLabelText('Start time')).toHaveValue('09:00');
    expect(screen.getByLabelText('End time')).toHaveValue('21:00');

    const dayButtons = screen
      .getAllByRole('button')
      .filter((button) => button.hasAttribute('aria-pressed'))
      .map((button) => button.textContent);

    expect(dayButtons).toEqual(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);
  });

  it('calendar-confirm-ui-1 Save preferences and continue saves the same values and goes to the calendar', async () => {
    const fetchMock = await renderConnectedForm();

    fireEvent.click(screen.getByRole('button', { name: 'Save preferences and continue' }));

    await waitFor(() => expect(push).toHaveBeenCalledExactlyOnceWith('/calendar'));
    expect(screen.getByText('Preferences saved.')).toBeInTheDocument();

    const [url, options] = fetchMock.mock.calls[1] as unknown as [string, RequestInit];
    expect(url).toBe('/api/preferences');
    expect(options.method).toBe('PUT');
    expect(JSON.parse(options.body as string)).toEqual(SAVED);
  });

  it('calendar-confirm-ui-1 invalid values show an error, are not saved, and stay on the page', async () => {
    const fetchMock = await renderConnectedForm();

    fireEvent.change(screen.getByLabelText('Daily study limit'), { target: { value: '0' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save preferences and continue' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Study durations must be greater than zero.',
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(push).not.toHaveBeenCalled();
  });

  it('calendar-confirm-ui-1 Cancel resets the form and goes to the calendar without saving', async () => {
    const fetchMock = await renderConnectedForm();
    const dailyLimit = screen.getByLabelText('Daily study limit');

    fireEvent.change(dailyLimit, { target: { value: '300' } });
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(dailyLimit).toHaveValue(120);
    expect(push).toHaveBeenCalledExactlyOnceWith('/calendar');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
