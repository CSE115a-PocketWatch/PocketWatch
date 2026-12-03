import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import LoginPage from './page';

// The page is async because it reads the URL, so wait for it before rendering.
async function renderLoginPage(error?: string) {
  render(await LoginPage({ searchParams: Promise.resolve({ error }) }));
}

describe('landing-page-ui-1: landing page', () => {
  it('landing-page-ui-1 shows the headline', async () => {
    await renderLoginPage();

    expect(
      screen.getByRole('heading', { level: 1, name: 'Plan your study week around your real calendar' }),
    ).toBeInTheDocument();
  });

  it('landing-page-ui-1 the sign-in button starts Google sign-in', async () => {
    await renderLoginPage();

    expect(screen.getByRole('link', { name: 'Sign in with Google' })).toHaveAttribute(
      'href',
      '/api/auth/google',
    );
  });

  it('landing-page-ui-1 shows the three steps', async () => {
    await renderLoginPage();

    expect(screen.getByRole('heading', { name: '1. Add your assignments' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '2. Set your study hours' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '3. Get a study plan' })).toBeInTheDocument();
  });

  it('landing-page-ui-1 shows an error when sign-in was cancelled', async () => {
    await renderLoginPage('access_denied');

    expect(screen.getByRole('alert')).toHaveTextContent('Sign-in was cancelled');
  });

  it('landing-page-ui-1 shows no error normally', async () => {
    await renderLoginPage();

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
