const LOCAL_DEV_ORIGIN = 'http://localhost:5175';

export function resolveSuperAdminSetupOrigin(input: {
  nodeEnv: string;
  origin?: string;
}): string {
  const raw = input.origin?.trim().replace(/\/$/, '') ?? '';
  const production = input.nodeEnv === 'production';

  if (production) {
    if (!raw) {
      throw new Error(
        'SUPER_ADMIN_APP_URL is required when NODE_ENV=production. Set the HTTPS Super Admin origin before issuing a setup link.',
      );
    }
    let parsed: URL;
    try {
      parsed = new URL(raw);
    } catch {
      throw new Error('SUPER_ADMIN_APP_URL must be a valid URL.');
    }
    if (parsed.protocol !== 'https:') {
      throw new Error('SUPER_ADMIN_APP_URL must use HTTPS in production.');
    }
    if (/localhost|127\.0\.0\.1/i.test(parsed.hostname)) {
      throw new Error('SUPER_ADMIN_APP_URL cannot be localhost in production.');
    }
    return raw;
  }

  if (!raw) return LOCAL_DEV_ORIGIN;
  return raw;
}

export function buildInitialSetupUrl(origin: string, rawToken: string): string {
  return `${origin.replace(/\/$/, '')}/auth/setup#token=${encodeURIComponent(rawToken)}`;
}

export function assertLegacyCredentialBootstrapDisabled(): never {
  throw new Error(
    'Legacy credential bootstrap is disabled. If no Super Admin exists, run npm run setup:initial-super-admin and send the owner the private link. If a Super Admin already exists, use the in-app invitation or password reset.',
  );
}
