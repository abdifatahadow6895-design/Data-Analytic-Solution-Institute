import { InstitutionSettings } from '../../models/InstitutionSettings';
import { ApiError } from '../../utils/ApiError';

/** Official DASI monthly package. One payment covers every selected course. */
export const OFFICIAL_MONTHLY_PACKAGE_PRICE_KES = 5000;

/** Confirmed contact number and M-Pesa Send Money recipient. */
export const OFFICIAL_MPESA_RECIPIENT = '+254715238217';

export function isOfficialMpesaRecipient(value: string | undefined | null): boolean {
  const digits = (value ?? '').replace(/\D/g, '');
  return digits === '254715238217' || digits === '0715238217' || digits === '715238217';
}

/** Format check for a Super-Admin-confirmed alternative. Not treated as confirmed by itself. */
export function isValidKenyanMpesaMobile(value: string | undefined | null): boolean {
  const digits = (value ?? '').replace(/\D/g, '');
  return /^2547\d{8}$/.test(digits) || /^07\d{8}$/.test(digits);
}

export function isConfirmedMpesaRecipient(value: string | undefined | null): boolean {
  return isOfficialMpesaRecipient(value);
}

export function canStoreMpesaRecipient(value: string | undefined | null): boolean {
  return isOfficialMpesaRecipient(value) || isValidKenyanMpesaMobile(value);
}

export function displayMpesaRecipient(value: string): string {
  const digits = value.replace(/\D/g, '');
  if (digits === '254715238217' || digits === '0715238217' || digits === '715238217') {
    return OFFICIAL_MPESA_RECIPIENT;
  }
  if (/^07\d{8}$/.test(digits)) return `+254${digits.slice(1)}`;
  if (/^2547\d{8}$/.test(digits)) return `+${digits}`;
  return value.replace(/\s/g, '');
}

export async function getMonthlyPackagePriceKes(): Promise<number> {
  const doc = await InstitutionSettings.findOne({ singleton: 'dasi' }).select('monthlyPackagePriceKes').lean();
  const stored = doc?.monthlyPackagePriceKes;
  if (typeof stored === 'number' && Number.isFinite(stored) && stored >= 1) return Math.round(stored);
  return OFFICIAL_MONTHLY_PACKAGE_PRICE_KES;
}

export async function resolveMpesaRecipient(): Promise<string | null> {
  const doc = await InstitutionSettings.findOne({ singleton: 'dasi' }).select('mpesaManualRecipient').lean();
  const fromDb = doc?.mpesaManualRecipient?.trim();
  if (fromDb && canStoreMpesaRecipient(fromDb)) return displayMpesaRecipient(fromDb);
  const fromEnv = process.env.MPESA_MANUAL_RECIPIENT?.trim();
  if (isOfficialMpesaRecipient(fromEnv)) return displayMpesaRecipient(fromEnv ?? '');
  return OFFICIAL_MPESA_RECIPIENT;
}

export async function assertMpesaRecipientConfigured(): Promise<string> {
  const recipient = await resolveMpesaRecipient();
  if (!recipient) {
    throw new ApiError(
      400,
      'M-Pesa payment instructions are not configured. Super Admin must set the confirmed recipient before a student can pay or submit a transaction reference.',
    );
  }
  return recipient;
}

export async function getManualPaymentInstructions() {
  const recipient = await resolveMpesaRecipient();
  const packagePriceKes = await getMonthlyPackagePriceKes();
  if (!recipient) {
    return {
      configured: false as const,
      recipient: null,
      packagePriceKes,
      method: 'mpesa_send_money' as const,
      steps: [] as string[],
      notice:
        'Payment instructions are awaiting configuration. The M-Pesa recipient has not been confirmed, so no pay-to number is shown and a transaction reference cannot be submitted.',
    };
  }
  return {
    configured: true as const,
    recipient,
    packagePriceKes,
    method: 'mpesa_send_money' as const,
    steps: [
      'Open M-Pesa on your phone.',
      'Select Send Money.',
      `Enter the payment recipient number: ${recipient}.`,
      `Enter KSh ${packagePriceKes.toLocaleString('en-KE')}. This monthly package price does not change with the number of courses selected.`,
      'Complete the payment.',
      'Copy your M-Pesa transaction reference and submit it for verification.',
    ],
    notice:
      'Payment remains pending until Super Admin verifies the transaction reference. Course access is not granted by submitting the reference.',
  };
}

export interface InstitutionSettingsView {
  monthlyPackagePriceKes: number;
  recipientConfigured: boolean;
  manualRecipient: string | null;
  publicRegistrationEnabled: boolean;
  maintenanceMode: boolean;
}

function presentSettings(doc: {
  monthlyPackagePriceKes?: number;
  mpesaManualRecipient?: string;
  publicRegistrationEnabled?: boolean;
  maintenanceMode?: boolean;
} | null): InstitutionSettingsView {
  const savedRecipient = doc?.mpesaManualRecipient?.trim() ?? '';
  const recipientConfigured = canStoreMpesaRecipient(savedRecipient);
  const storedPrice = doc?.monthlyPackagePriceKes;
  return {
    monthlyPackagePriceKes:
      typeof storedPrice === 'number' && Number.isFinite(storedPrice) && storedPrice >= 1
        ? Math.round(storedPrice)
        : OFFICIAL_MONTHLY_PACKAGE_PRICE_KES,
    recipientConfigured,
    manualRecipient: recipientConfigured ? displayMpesaRecipient(savedRecipient) : null,
    publicRegistrationEnabled: doc?.publicRegistrationEnabled !== false,
    maintenanceMode: doc?.maintenanceMode === true,
  };
}

export async function getAdminInstitutionSettings(): Promise<InstitutionSettingsView> {
  const doc = await InstitutionSettings.findOne({ singleton: 'dasi' }).lean();
  return presentSettings(doc);
}

export async function getPublicSiteStatus() {
  const settings = await getAdminInstitutionSettings();
  const registrationOpen = settings.publicRegistrationEnabled && !settings.maintenanceMode;
  const notice = settings.maintenanceMode
    ? 'DASI is undergoing maintenance. Existing students and Super Admin can still sign in. New registration is paused.'
    : settings.publicRegistrationEnabled
      ? null
      : 'Public registration is closed. Existing students can still sign in.';
  return {
    maintenanceMode: settings.maintenanceMode,
    publicRegistrationEnabled: settings.publicRegistrationEnabled,
    registrationOpen,
    notice,
  };
}

export async function assertPublicRegistrationOpen(): Promise<void> {
  const status = await getPublicSiteStatus();
  if (status.maintenanceMode) {
    throw new ApiError(
      403,
      'New registration is paused while maintenance mode is on. Existing students can still sign in.',
    );
  }
  if (!status.publicRegistrationEnabled) {
    throw new ApiError(403, 'Public registration is closed. Existing students can still sign in.');
  }
}

export async function updateInstitutionSettings(
  input: {
    monthlyPackagePriceKes?: number;
    mpesaManualRecipient?: string;
    confirmRecipient?: boolean;
    publicRegistrationEnabled?: boolean;
    maintenanceMode?: boolean;
  },
  adminId: string,
): Promise<InstitutionSettingsView> {
  if (input.mpesaManualRecipient !== undefined) {
    if (input.confirmRecipient !== true) {
      throw new ApiError(400, 'Confirm the M-Pesa recipient before saving a change.');
    }
    if (!canStoreMpesaRecipient(input.mpesaManualRecipient)) {
      throw new ApiError(400, 'Enter a valid M-Pesa recipient, such as +254715238217.');
    }
  }
  if (
    input.monthlyPackagePriceKes !== undefined &&
    (!Number.isInteger(input.monthlyPackagePriceKes) || input.monthlyPackagePriceKes < 1)
  ) {
    throw new ApiError(400, 'Monthly package price must be a whole number of at least 1 KSh.');
  }

  const existing = await InstitutionSettings.findOne({ singleton: 'dasi' });
  const doc =
    existing ??
    new InstitutionSettings({
      singleton: 'dasi',
      monthlyPackagePriceKes: OFFICIAL_MONTHLY_PACKAGE_PRICE_KES,
      mpesaManualRecipient: '',
      publicRegistrationEnabled: true,
      maintenanceMode: false,
    });
  if (input.monthlyPackagePriceKes !== undefined) doc.monthlyPackagePriceKes = input.monthlyPackagePriceKes;
  const previousRecipient = doc.mpesaManualRecipient?.trim() || OFFICIAL_MPESA_RECIPIENT;
  if (input.mpesaManualRecipient !== undefined) {
    doc.mpesaManualRecipient = displayMpesaRecipient(input.mpesaManualRecipient);
  }
  if (input.publicRegistrationEnabled !== undefined) {
    doc.publicRegistrationEnabled = input.publicRegistrationEnabled;
  }
  if (input.maintenanceMode !== undefined) doc.maintenanceMode = input.maintenanceMode;
  await doc.save();

  const saved = presentSettings(doc);
  const { writeAuditLog } = await import('../audit/auditService');
  await writeAuditLog({
    actorId: adminId,
    action: 'institution.settings.update',
    success: true,
    metadata: {
      monthlyPackagePriceKes: saved.monthlyPackagePriceKes,
      recipientConfigured: saved.recipientConfigured,
      publicRegistrationEnabled: saved.publicRegistrationEnabled,
      maintenanceMode: saved.maintenanceMode,
      ...(input.mpesaManualRecipient !== undefined
        ? {
            previousRecipient,
            newRecipient: saved.manualRecipient,
            recipientConfirmed: true,
          }
        : {}),
    },
  });
  return saved;
}

export async function updateInstitutionBilling(
  input: { monthlyPackagePriceKes?: number; mpesaManualRecipient?: string; confirmRecipient?: boolean },
  adminId: string,
) {
  return updateInstitutionSettings(input, adminId);
}
