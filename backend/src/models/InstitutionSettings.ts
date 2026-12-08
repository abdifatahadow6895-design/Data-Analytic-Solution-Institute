import mongoose, { Schema, type Document, type Model } from 'mongoose';

export interface IInstitutionSettings {
  singleton: 'dasi';
  monthlyPackagePriceKes: number;
  mpesaManualRecipient: string;
  publicRegistrationEnabled: boolean;
  maintenanceMode: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface IInstitutionSettingsDocument extends IInstitutionSettings, Document {}

const institutionSettingsSchema = new Schema<IInstitutionSettingsDocument>(
  {
    singleton: { type: String, required: true, unique: true, default: 'dasi' },
    monthlyPackagePriceKes: { type: Number, required: true, min: 1, default: 5000 },
    mpesaManualRecipient: { type: String, default: '', maxlength: 20 },
    publicRegistrationEnabled: { type: Boolean, default: true },
    maintenanceMode: { type: Boolean, default: false },
  },
  { timestamps: true, versionKey: false },
);

export const InstitutionSettings: Model<IInstitutionSettingsDocument> =
  mongoose.models.InstitutionSettings ??
  mongoose.model<IInstitutionSettingsDocument>('InstitutionSettings', institutionSettingsSchema);
