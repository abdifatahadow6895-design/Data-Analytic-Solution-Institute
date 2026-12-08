/**
 * Legacy credential bootstrap is disabled.
 * First Super Admin must be created by the owner via the private setup link:
 *   npm run setup:initial-super-admin
 *
 * Recovery:
 * - No Super Admin yet: re-issue the setup link (does not set the owner's password).
 * - Super Admin exists: use in-app invitation or password reset.
 */
import { assertLegacyCredentialBootstrapDisabled } from '../services/auth/superAdminSetupOrigin';

try {
  assertLegacyCredentialBootstrapDisabled();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
