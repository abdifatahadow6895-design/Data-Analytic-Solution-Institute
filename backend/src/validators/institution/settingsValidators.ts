import { z } from 'zod';

export const updateSiteSettingsSchema = z
  .object({
    mpesaManualRecipient: z.string().trim().min(5).max(20).optional(),
    confirmRecipient: z.literal(true).optional(),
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
  )
  .refine((value) => value.mpesaManualRecipient === undefined || value.confirmRecipient === true, {
    message: 'Confirm the M-Pesa recipient before saving a change',
    path: ['confirmRecipient'],
  });
