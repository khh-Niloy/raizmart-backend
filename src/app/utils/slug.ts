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

export async function generateUniqueSlug(
  baseText: string,
  existsFn: (slug: string) => Promise<boolean>
): Promise<string> {
  const base = toSlug(baseText);
  if (!(await existsFn(base))) return base;

  let counter = 2;
  while (true) {
    const candidate = `${base}-${counter}`;
    if (!(await existsFn(candidate))) return candidate;
    counter += 1;
  }
}


