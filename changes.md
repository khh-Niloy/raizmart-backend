## Phone-based Auth Support and Related Updates

- **Overview**: Added support for user registration and login via phone number in addition to email. Adjusted model constraints, validation, services, and middleware. JWT payload now includes `phone` when present. Cookies behavior unchanged.

### Model
- **File**: `src/app/modules/user/user.model.ts`
  - Made `email` optional and unique; kept lowercase normalization.
  - Added `phone` field with `unique: true`.
  - Rationale: Allow accounts identified by email or phone; both can be used, neither is strictly required simultaneously.

### Validation
- **File**: `src/app/modules/user/user.validation.ts`
  - Updated `userCreateZodSchema`:
    - `email` is now optional (with format and length checks preserved).
    - Added `phone` with regex validation (supports `+8801XXXXXXXXX`, `01XXXXXXXXX`, and general E.164-like `+?\d{10,15}`).
    - Added `.refine()` rule to require at least one of `email` or `phone`.

### User Registration Service
- **File**: `src/app/modules/user/user.service.ts`
  - Accepts `{ email, phone, password, confirmPassword, name }`.
  - Enforces that at least one of `email` or `phone` is provided.
  - Checks uniqueness for both `email` and `phone` separately with clear error messages.
  - Creates the user with whichever identifier(s) are provided.
  - Sets `authProvider.providerId` to the provided identifier (`email` or `phone`).
  - JWT payload now includes `{ userId, email, phone, role }`.

### Login Service
- **File**: `src/app/modules/auth/auth.service.ts`
  - Accepts `{ email, phone, password }` for login.
  - If both `email` and `phone` are provided, searches with `$or`; otherwise uses the single provided identifier.
  - Returns error if neither identifier is provided.
  - JWT payload now includes `{ userId, email, phone, role }`.

### Authorization Middleware
- **File**: `src/app/middleware/roleBasedProtection.ts`
  - Now resolves the current user by `userId` from the access token instead of `email`.
  - Rationale: `email` or `phone` may be optional; `userId` is reliable and always present in the token.

### JWT & Cookies
- **Files**: `src/app/utils/jwt.ts`, `src/app/utils/cookiesService.ts`
  - No functional changes to token generation or cookie handling.
  - Tokens now carry `phone` when available; consumers should treat `phone` as optional.

### Behavioral Notes
- Registering with email only: works; `phone` will be undefined in the JWT.
- Registering with phone only: works; `email` will be undefined in the JWT.
- Protected routes rely on `userId` for identity; unaffected by missing `email` or `phone`.
- Google OAuth path remains email-based (unchanged).

### Impacted Files Summary
- `src/app/modules/user/user.model.ts` (email optional, phone unique)
- `src/app/modules/user/user.validation.ts` (either email or phone required)
- `src/app/modules/user/user.service.ts` (register by email or phone; JWT includes phone)
- `src/app/modules/auth/auth.service.ts` (login by email or phone; JWT includes phone)
- `src/app/middleware/roleBasedProtection.ts` (lookup by userId)


