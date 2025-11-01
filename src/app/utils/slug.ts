export function toSlug(input: string): string {
  return input
    .toString()
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function generateSlug(baseText: string): string {
  return toSlug(baseText);
}

/**
 * Generates a unique slug by checking if it already exists.
 * If the slug exists, appends a number (e.g., "my-title-2", "my-title-3") until a unique slug is found.
 * @param baseText - The text to generate the slug from
 * @param checkExists - Async function that returns true if the slug exists
 * @returns A unique slug
 */
export async function generateUniqueSlug(
  baseText: string,
  checkExists: (slug: string) => Promise<boolean>
): Promise<string> {
  const baseSlug = toSlug(baseText);
  let slug = baseSlug;
  let counter = 1;

  // Check if the base slug exists
  while (await checkExists(slug)) {
    slug = `${baseSlug}-${counter}`;
    counter++;
  }

  return slug;
}

