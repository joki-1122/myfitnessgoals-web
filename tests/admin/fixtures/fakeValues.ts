/**
 * Made-up stand-in values for tests. They are built at runtime so no
 * token-shaped literal sits next to a credential field.
 */
export function fakeValue(tag: string): string {
  return `mock-${tag}`;
}
