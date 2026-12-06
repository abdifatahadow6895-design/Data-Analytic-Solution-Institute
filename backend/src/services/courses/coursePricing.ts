import type { ICourse } from '../../models/Course';

export type CoursePricingModel = 'one_time' | 'monthly';

/** Historical one-time enrolments keep access until Super Admin applies an explicit policy. */
export const ONE_TIME_ACCESS_EXPIRES_AT = new Date('2099-12-31T23:59:59.000Z');

/**
 * Add one calendar month in UTC, clamping the day when the next month is shorter
 * (for example 31 Jan → 28/29 Feb).
 */
export function addCalendarMonth(from: Date): Date {
  const year = from.getUTCFullYear();
  const month = from.getUTCMonth();
  const day = from.getUTCDate();
  const lastDayNext = new Date(Date.UTC(year, month + 2, 0)).getUTCDate();
  const clampedDay = Math.min(day, lastDayNext);
  return new Date(
    Date.UTC(
      year,
      month + 1,
      clampedDay,
      from.getUTCHours(),
      from.getUTCMinutes(),
      from.getUTCSeconds(),
      from.getUTCMilliseconds(),
    ),
  );
}

/** Price used for a new monthly checkout. Returns null when Super Admin has not set a price. */
export function configuredMonthlyPriceKes(
  course: Pick<ICourse, 'monthlyPriceKes'>,
): number | null {
  const amount = course.monthlyPriceKes;
  if (!Number.isFinite(amount) || amount < 1) return null;
  return amount;
}

export function courseUnitPriceKes(
  course: Pick<ICourse, 'pricingModel' | 'oneTimePriceKes' | 'monthlyPriceKes'>,
): number {
  if (course.pricingModel === 'monthly') {
    return course.monthlyPriceKes;
  }
  return course.oneTimePriceKes;
}
