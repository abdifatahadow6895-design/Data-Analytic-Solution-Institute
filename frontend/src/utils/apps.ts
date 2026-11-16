/** Cross-application URLs. Public course pages live in this same frontend app. */
export const PUBLIC_APP_URL = import.meta.env.VITE_PUBLIC_APP_URL ?? 'http://localhost:5173';
export const SUPER_ADMIN_APP_URL =
  import.meta.env.VITE_SUPER_ADMIN_APP_URL ?? 'http://localhost:5175';

export function publicCourseUrl(slug: string): string {
  return `/courses/${slug}`;
}

export function publicCatalogUrl(): string {
  return '/courses';
}
