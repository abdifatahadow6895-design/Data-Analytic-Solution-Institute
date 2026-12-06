import { z } from 'zod';

export const updateSiteSettingsSchema = z
  .object({
    mpesaManualRecipient: z.string().trim().min(5).max(20).optional(),
    publicRegistrationEnabled: z.boolean().optional(),
    maintenanceMode: z.boolean().optional(),
  })
  .strict()
  .refine(
    (value) =>
      value.mpesaManualRecipient !== undefined ||
      value.publicRegistrationEnabled !== undefined ||
      value.maintenanceMode !== undefined,
    { message: 'Provide a recipient number or a site setting' },
  );
