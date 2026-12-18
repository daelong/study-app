export function GoogleButton({
  onClick,
  disabled,
  compact = false,
  primary = false,
}: {
  onClick: () => void;
  disabled: boolean;
  compact?: boolean;
  primary?: boolean;
}) {
  return (
    <button
      className={
        compact
          ? "google compact-login"
          : primary
            ? "google primary"
            : "google secondary"
      }
      onClick={onClick}
      disabled={disabled}
    >
      <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true">
        <path
          fill="#4285F4"
          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.57c2.09-1.93 3.27-4.77 3.27-8.09Z"
        />
        <path
          fill="#34A853"
          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.76c-.99.66-2.25 1.06-3.71 1.06a6.6 6.6 0 0 1-6.16-4.55H2.16v2.84A11 11 0 0 0 12 23Z"
        />
        <path
          fill="#FBBC05"
          d="M5.84 14.09a6.6 6.6 0 0 1 0-4.18V7.07H2.16a11 11 0 0 0 0 9.86z"
        />
        <path
          fill="#EA4335"
          d="M12 5.36a5.97 5.97 0 0 1 4.21 1.65l3.15-3.15A10.54 10.54 0 0 0 12 1a11 11 0 0 0-9.84 6.07l3.68 2.84A6.6 6.6 0 0 1 12 5.36Z"
        />
      </svg>
      {compact ? "로그인" : "Google로 로그인"}
    </button>
  );
}
