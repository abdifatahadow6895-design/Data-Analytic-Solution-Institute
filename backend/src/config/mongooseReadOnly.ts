import mongoose from 'mongoose';

/** Must be imported before any Mongoose model. Prevents index and collection auto-creation. */
mongoose.set('autoIndex', false);
mongoose.set('autoCreate', false);

export const MONGOOSE_READ_ONLY_CONNECT_OPTIONS = {
  autoIndex: false,
  autoCreate: false,
} as const;
