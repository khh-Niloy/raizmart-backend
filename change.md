## Product Search (Backend + Frontend guide)

We added a paginated search endpoint that matches products by name (case-insensitive regex) and also checks `searchTags`.

### Endpoint

- GET `/api/v1/products/search`
- Query params:
  - `q` (required): search term (case-insensitive)
  - `page` (optional): default 1
  - `limit` (optional): default 12, max 100
  - `sort` (optional): `newest` | `oldest` | `price_asc` | `price_desc` | custom (e.g., `-createdAt,name`)

Examples
- `/api/v1/products/search?q=iphone%2016&page=1&limit=12&sort=newest`
- `/api/v1/products/search?q=macbook%20pro&sort=price_desc`

### Response
```
{
  success: true,
  message: "Products fetched",
  items: [
    {
      _id, name, slug,
      category: { _id, name, slug },
      subCategory: { _id, name, slug },
      subSubCategory: { _id, name, slug },
      brand: { _id, name, slug },
      variants: [...], attributes: [...]
    },
    ...
  ],
  meta: { total, page, limit, pages }
}
```

Notes
- Search uses case-insensitive regex on `name` and `searchTags` for broader coverage.
- Pagination/sorting behavior matches the listings endpoints.

### Next.js usage

Server (App Router, SSR)
```tsx
// app/search/page.tsx
async function fetchSearch(searchParams: Record<string, string | string[] | undefined>) {
  const q = (searchParams.q as string) || '';
  if (!q) return { items: [], meta: { total: 0, page: 1, limit: 12, pages: 1 } };

  const qs = new URLSearchParams({
    q,
    page: (searchParams.page as string) || '1',
    limit: (searchParams.limit as string) || '12',
    sort: (searchParams.sort as string) || 'newest',
  }).toString();

  const res = await fetch(`${process.env.NEXT_PUBLIC_API_BASE}/api/v1/products/search?${qs}`, { cache: 'no-store' });
  if (!res.ok) throw new Error('Failed to search');
  return res.json();
}
```

Client (debounced input)
```tsx
import { useEffect, useMemo, useState } from 'react';

export function SearchBox() {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ items: [], meta: { total: 0, page: 1, limit: 12, pages: 1 } });

  const debouncedQ = useMemo(() => {
    let t: any; return (value: string, cb: (v: string) => void) => {
      if (t) clearTimeout(t);
      t = setTimeout(() => cb(value), 400);
    };
  }, []);

  useEffect(() => {
    if (!q.trim()) { setData({ items: [], meta: { total: 0, page: 1, limit: 12, pages: 1 } }); return; }
    const run = (val: string) => {
      const qs = new URLSearchParams({ q: val, page: String(page), limit: '12', sort: 'newest' }).toString();
      fetch(`${process.env.NEXT_PUBLIC_API_BASE}/api/v1/products/search?${qs}`)
        .then(r => r.json())
        .then(setData);
    };
    debouncedQ(q, run);
  }, [q, page, debouncedQ]);

  return (
    <div>
      <input value={q} onChange={e => { setQ(e.target.value); setPage(1); }} placeholder="Search products..." />
      {/* render suggestions / results from data.items */}
    </div>
  );
}
```

### UX tips
- Debounce 300–500ms to limit requests as the user types.
- Keep `q`, `page`, `limit`, `sort` in URL query to persist/share searches.
- Use `items` for results and `meta` to drive pagination controls.

### Backend implementation notes
- Regex is escaped to prevent malformed patterns: `new RegExp(escape(q), 'i')`.
- We run list and count queries concurrently (`Promise.all`) to reduce latency.
- Indexes added: `productSchema.index({ name: 1 })` to improve search performance on `name`.


