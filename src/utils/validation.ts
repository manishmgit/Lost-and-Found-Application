export function normalizeUsernameInput(raw: string): string {
  return raw.trim().replace(/\s+/g, '');
}

export function validateUsernameFormat(raw: string): string | null {
  const cleaned = normalizeUsernameInput(raw);
  if (!cleaned) {
    return 'Enter a username.';
  }
  if (cleaned.length < 3 || cleaned.length > 24) {
    return 'Username must be between 3 and 24 characters.';
  }
  if (!/^[a-zA-Z0-9_.-]+$/.test(cleaned)) {
    return 'Use only letters, numbers, underscores, dots, or hyphens.';
  }
  return null;
}

export function validateEmailFormat(raw: string): string | null {
  const cleaned = raw.trim().toLowerCase();
  if (!cleaned) {
    return 'Enter your email address.';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
    return 'Enter a valid email address.';
  }
  return null;
}

export function validatePassword(raw: string): string | null {
  if (!raw) {
    return 'Enter a password.';
  }
  if (raw.length < 6) {
    return 'Password must be at least 6 characters.';
  }
  return null;
}
