## Catalog API: Listing and Product Detail (Backend changes + Frontend guide)

This document explains the endpoints we added for product listings by category slugs and product detail by product slug, why they exist, and exactly how the frontend should call them. You can hand this file to the frontend.

### New/Updated Backend Pieces

- Reusable pagination util: `src/app/utils/pagination.ts`
  - `parsePagination({ page, limit, sort }) -> { page, limit, skip, sort }`
  - `buildMeta(total, page, limit) -> { total, page, limit, pages }`
  - Sort supports: `newest`, `oldest`, `price_asc`, `price_desc`, or custom comma-separated fields (prefix `-` for desc)

- Product listings by hierarchical slugs:
  - Service: `getProductsBySlugsService` in `src/app/modules/product/product.service.ts`
  - Controller: `getProductsBySlugs` in `src/app/modules/product/product.controller.ts`
  - Route: `GET /api/v1/products/by-slugs` in `src/app/modules/product/product.route.ts`
  - Behavior: resolves `category`/`subcategory`/`subsubcategory` slugs to IDs, validates the chain, applies pagination + sort, returns lean items with minimal populates + `meta` + `context`.

- Product detail by product slug:
  - Service: `getProductBySlugService` in `src/app/modules/product/product.service.ts`
  - Controller: `getProductBySlug` in `src/app/modules/product/product.controller.ts`
  - Route: `GET /api/v1/products/by-slug?slug=<product-slug>` in `src/app/modules/product/product.route.ts`
  - Behavior: finds a single product by `slug`, returns it with `category`, `subCategory`, `subSubCategory`, `brand` populated.

- Indexes added for listing performance in `product.model.ts`:
  - `{ category: 1 }`, `{ category: 1, subCategory: 1 }`, `{ category: 1, subCategory: 1, subSubCategory: 1 }`

---

## Endpoints and Contracts

### 1) Listing: GET /api/v1/products/by-slugs

Query params (all optional except as needed for context):
- `category`: category slug, e.g. `apple-products`
- `subcategory`: subcategory slug, e.g. `iphone`
- `subsubcategory`: sub-sub-category slug, e.g. `m4-series-chip`
- `page`: number (default 1)
- `limit`: number (default 12, max 100)
- `sort`: `newest` | `oldest` | `price_asc` | `price_desc` | custom (e.g. `-createdAt,name`)

Rules:
- Provide only the slugs present in the current URL depth.
- Chain is validated when multiple are present (subcategory must belong to category, subSubCategory must belong to subcategory). 404 on missing slug, 400 on invalid chain.

Examples:
- `/api/v1/products/by-slugs?category=apple-products`
- `/api/v1/products/by-slugs?category=apple-products&subcategory=iphone`
- `/api/v1/products/by-slugs?category=apple-products&subcategory=macbook`
- `/api/v1/products/by-slugs?category=apple-products&subcategory=macbook&subsubcategory=m4-series-chip&page=2&limit=24&sort=price_desc`

Response shape:
```
{
  success: true,
  message: "Products fetched",
  items: [
    {
      _id, name, slug, description, status, isFeatured,
      category: { _id, name, slug },
      subCategory: { _id, name, slug },
      subSubCategory: { _id, name, slug },
      brand: { _id, name, slug },
      attributes: [ ... ],
      variants: [
        { sku, finalPrice, stock, isActive, attributeCombination: [ ... ] }
      ]
    },
    ...
  ],
  meta: { total, page, limit, pages },
  context: {
    category?: { _id, name, slug },
    subcategory?: { _id, name, slug },
    subSubCategory?: { _id, name, slug }
  }
}
```

What the frontend uses:
- `items`: render the grid
- `meta`: render pagination UI (page numbers/prev/next)
- `context`: breadcrumb and H1 (e.g., show category/subcategory names)

Mapping from SEO URLs to API calls:
- `/category/apple-products` → `?category=apple-products`
- `/category/apple-products/iphone` → `?category=apple-products&subcategory=iphone`
- `/category/apple-products/macbook` → `?category=apple-products&subcategory=macbook`
- `/category/apple-products/macbook/m4-series-chip` → `?category=apple-products&subcategory=macbook&subsubcategory=m4-series-chip`

Add paging/sorting as query params: `&page=2&limit=12&sort=price_desc`

### 2) Product Detail: GET /api/v1/products/by-slug?slug=<product-slug>

Required query:
- `slug`: product slug (e.g., `iphone-16-pro-max-space-black-256gb`)

Response (200):
```
{
  success: true,
  message: "Product fetched",
  data: {
    _id, name, slug, description, status, isFeatured,
    category: { _id, name, slug },
    subCategory: { _id, name, slug },
    subSubCategory: { _id, name, slug },
    brand: { _id, name, slug },
    attributes: [ ... ],
    variants: [ ... ]
  }
}
```

What the frontend uses:
- `data`: full product for the PDP
- You can derive breadcrumbs from `data.category/subCategory/subSubCategory` + the current route

---

## Frontend Usage Guide (Next.js)

The same endpoints are used regardless of whether you’re at `/category/phones` or a deeper path like `/category/apple-products/iphone`. You only change the query params you pass based on the route segments.

### Listing Pages

From any category path, call `/api/v1/products/by-slugs` with the relevant slugs.

Example (SSR, App Router):
```tsx
// app/category/[category]/[...rest]/page.tsx
// Supports 1-3 segments by reading params and mapping to query
async function fetchListing(params: { category: string; rest?: string[] }, searchParams: Record<string, string | string[] | undefined>) {
  const [subcategory, subsubcategory] = params.rest || [];
  const qs = new URLSearchParams({
    category: params.category,
    ...(subcategory ? { subcategory } : {}),
    ...(subsubcategory ? { subsubcategory } : {}),
    page: (searchParams.page as string) || "1",
    limit: (searchParams.limit as string) || "12",
    sort: (searchParams.sort as string) || "newest",
  }).toString();

  const res = await fetch(`${process.env.NEXT_PUBLIC_API_BASE}/api/v1/products/by-slugs?${qs}`, { cache: 'no-store' });
  if (!res.ok) throw new Error('Failed to fetch products');
  return res.json();
}
```

Use `items` to render the grid, `meta` for pagination, `context` for headings/breadcrumbs. Product cards should link to a detail URL that includes the product’s slug (see below).

### Product Detail Page (PDP)

You can preserve the category path for SEO/UX, e.g.: `/category/apple-products/iphone/<product-slug>`.

On the PDP, extract the `<product-slug>` and call:

```tsx
// app/category/[category]/[subcategory]/[product]/page.tsx
async function fetchProduct(slug: string) {
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_BASE}/api/v1/products/by-slug?slug=${encodeURIComponent(slug)}`, { cache: 'no-store' });
  if (!res.ok) throw new Error('Product not found');
  return res.json();
}
```

Render `data` to display product images, variants, specs, etc. Use `data.category/...` to render breadcrumbs.

### Building Links from Listing to PDP

- Each `items[i]` has `slug`. Build the href that includes the current category path + product slug.
- Examples:
  - On `/category/apple-products` → card link `/category/apple-products/${product.slug}`
  - On `/category/apple-products/iphone` → `/category/apple-products/iphone/${product.slug}`

The backend does not require category slugs to fetch the product detail (only product slug), but keeping the full path is good for SEO and user context.

### Pagination and Sorting

- Keep `page`, `limit`, `sort` in the URL query string. When the user changes any, navigate to the same path with updated query.
- Call the same listing endpoint; it will return updated `items` and `meta`.

### What I expect the frontend to implement

- Parse route segments into slugs (category, subcategory, optional subsubcategory) for listing pages.
- Call `GET /api/v1/products/by-slugs` with those slugs + `page`, `limit`, `sort`.
- Render `items`, `meta`, `context`. Provide pagination and sorting UI.
- From each product card, navigate to a PDP that includes the product’s slug in the URL.
- On the PDP, call `GET /api/v1/products/by-slug?slug=<product-slug>` and render the product detail.

That’s all the backend expects; no additional data is required. The same pattern works for `/category/phones` or any other category path.


