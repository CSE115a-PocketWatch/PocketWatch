interface GoogleButtonProps {
  // "outline" is the original look. "filled" is a solid purple button.
  variant?: 'outline' | 'filled';
}

export function GoogleButton({ variant = 'outline' }: GoogleButtonProps) {
  const colors =
    variant === 'filled'
      ? 'bg-primary-2 text-grey-100 hover:opacity-90'
      : 'text-primary-2 hover:bg-primary-2 hover:text-grey-100';

  return (
    <a
      href="/api/auth/google"
      className={`block w-full rounded-md border border-primary-2 py-2 text-center text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-2 ${colors}`}
    >
      Sign in with Google
    </a>
  );
}
