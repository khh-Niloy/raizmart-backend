// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
export type PaginationQuery = {
  page?: number | string;
  limit?: number | string;
  sort?: string;
};

// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
export type ParsedPagination = {
  page: number;
  limit: number;
  skip: number;
  sort: Record<string, 1 | -1>;
};

const DEFAULT_LIMIT = 12;
const MAX_LIMIT = 100;

export function parsePagination(query: PaginationQuery): ParsedPagination {
  const rawPage = Number(query.page ?? 1);
  const rawLimit = Number(query.limit ?? DEFAULT_LIMIT);

  const page = Number.isFinite(rawPage) && rawPage > 0 ? Math.floor(rawPage) : 1;
  const limitUncapped = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.floor(rawLimit) : DEFAULT_LIMIT;
  const limit = Math.min(limitUncapped, MAX_LIMIT);
  const skip = (page - 1) * limit;

  const sort = parseSort(query.sort);

  return { page, limit, skip, sort };
}

export function buildMeta(total: number, page: number, limit: number) {
  const pages = Math.max(1, Math.ceil(total / Math.max(1, limit)));
  return { total, page, limit, pages };
}

function parseSort(sortParam?: string): Record<string, 1 | -1> {
  if (!sortParam) {
    return { createdAt: -1 };
  }

  // Friendly aliases
  if (sortParam === "newest") return { createdAt: -1 };
  if (sortParam === "oldest") return { createdAt: 1 };
  if (sortParam === "price_asc") return { "variants.finalPrice": 1 };
  if (sortParam === "price_desc") return { "variants.finalPrice": -1 };

  // Generic: comma separated fields, prefix '-' for desc
  const fields = sortParam.split(",").map(s => s.trim()).filter(Boolean);
  if (fields.length === 0) return { createdAt: -1 };

  const sort: Record<string, 1 | -1> = {};
  for (const field of fields) {
    if (!field) continue;
    if (field.startsWith("-")) {
      sort[field.slice(1)] = -1;
    } else {
      sort[field] = 1;
    }
  }
  return Object.keys(sort).length ? sort : { createdAt: -1 };
}


