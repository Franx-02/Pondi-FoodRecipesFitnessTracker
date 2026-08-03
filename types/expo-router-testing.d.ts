/**
 * `expo-router/testing-library` registers extra jest matchers at runtime but
 * ships no type augmentation for them, so declare the ones we use.
 */
declare namespace jest {
  interface Matchers<R> {
    toHavePathname(pathname: string): R;
    toHavePathnameWithParams(pathname: string): R;
    toHaveSegments(segments: string[]): R;
    toHaveSearchParams(params: Record<string, string | string[]>): R;
  }
}
