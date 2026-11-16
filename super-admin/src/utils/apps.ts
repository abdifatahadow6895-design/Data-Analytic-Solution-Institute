export const PUBLIC_APP_URL = import.meta.env.VITE_PUBLIC_APP_URL ?? 'http://localhost:5173';

export function publicCourseUrl(slug: string): string {
  return `${PUBLIC_APP_URL}/courses/${slug}`;
}
