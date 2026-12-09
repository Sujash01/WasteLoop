# WasteLoop MongoDB Schema Documentation

This document describes the MongoDB collections, field definitions, validation rules, relationships, indexes, and query patterns defined by the Mongoose models in `server/models.js` and input schemas in `server/domain.js`.

## Database & Connection Configuration

- **Target Database**: `wasteloop`
- **ODM**: Mongoose (`mongoose` v8)
- **Initialization Command**: `npm run db:init` (`scripts/db-init.js`)
  - Validates `MONGODB_URI` (must start with `mongodb://` or `mongodb+srv://`) and checks `JWT_SECRET` (`>= 32` characters) without exposing values.
  - Uses `server/db.js` (`connectDatabase` / `resolveDbName` / `configureMongoDns`), shared with `server/index.js`, `scripts/integration.js`, and `server/promote.js`. Both the application and `db:init` target `wasteloop` when the URI path is `/` or empty. When optional `MONGODB_DNS_SERVERS` (e.g., `8.8.8.8,8.8.4.4`) is set, it configures process-level `node:dns` resolvers before Mongoose connects; otherwise it preserves system-default DNS.
  - Creates missing collections idempotently without modifying existing data, and ensures all schema indexes via `Model.init()`.

---

## Entity Relationship Overview

```mermaid
erDiagram
    USERS ||--o{ PICKUPS : "owns (owner -> _id)"
    USERS {
        ObjectId _id PK
        string name
        string email UK
        string city
        string passwordHash "select: false"
        string role "citizen | collector"
        date createdAt
        date updatedAt
    }
    PICKUPS {
        ObjectId _id PK
        string id UK "WL-YYMMDD-HEX12"
        ObjectId owner FK "ref: User"
        string citizenName
        string mobile
        string email
        string city
        string address
        string pincode
        string wasteCategory
        number weight "1..5000"
        string pickupDate "YYYY-MM-DD"
        string remarks
        string status "Pending..Completed"
        number points
        object photo "select: false (WebP)"
        date createdAt
        date updatedAt
    }
    CONTACTS {
        ObjectId _id PK
        string name
        string email
        string subject
        string message
        date createdAt
        date updatedAt
    }
```

- **`users` -> `pickups` (1:N)**: Every pickup references its creator via `pickups.owner` (`ObjectId`, `ref: 'User'`). Citizens can only read, update (`Pending` only), or delete (`Pending` only) pickups where `owner` matches their `User._id`. Collectors can read all pickups and advance status.
- **`contacts`**: Standalone collection storing support/contact form submissions.
- **Recycling Centers**: Loaded from `data/recycling-centers.json` (with optional Redis caching in `server/directory.js`), not stored in MongoDB.

---

## Collections

### 1. `users` (`User` model)

Stores registered citizen and collector accounts.

| Field | Type | Mongoose Rules | API / Zod Validation (`server/domain.js`) | Notes |
| --- | --- | --- | --- | --- |
| `_id` | `ObjectId` | Auto-generated PK | — | Referenced by `pickups.owner` and JWT `sub` |
| `name` | `String` | `required: true` | Trimmed, `2..100` chars | First space-delimited token shown on public leaderboard |
| `email` | `String` | `required: true`, `unique: true` | Trimmed, valid email, max `254` chars, lowercased | Login identifier |
| `city` | `String` | `required: true` | Trimmed, `2..80` chars | Shown on leaderboard & pre-filled in pickup form |
| `passwordHash` | `String` | `required: true`, `select: false` | Password `>= 8` chars, `<= 72` UTF-8 bytes | Bcrypt hash (cost factor `12`) |
| `role` | `String` | `enum: ['citizen', 'collector']`, `default: 'citizen'` | Excluded from `registration` (`.strict()` rejects `role`) | Promoted via `server/promote.js` |
| `createdAt` | `Date` | Auto (`timestamps: true`) | — | Creation timestamp |
| `updatedAt` | `Date` | Auto (`timestamps: true`) | — | Last update timestamp |

#### Indexes on `users`
| Index Name | Keys | Options | Purpose |
| --- | --- | --- | --- |
| `_id_` | `{ _id: 1 }` | Primary | Default document lookup (`User.findById`) |
| `email_1` | `{ email: 1 }` | `unique: true` | Enforce unique accounts & fast login/promotion lookup |

---

### 2. `pickups` (`Pickup` model)

Stores waste pickup requests, workflow status, earned points, and optional WebP photos.

| Field | Type | Mongoose Rules | API / Zod Validation (`server/domain.js`) | Notes |
| --- | --- | --- | --- | --- |
| `_id` | `ObjectId` | Auto-generated PK | — | Internal MongoDB ID (stripped from public API JSON) |
| `id` | `String` | `required: true`, `unique: true` | `/^WL-\d{6}-[0-9A-F]{12}$/` (uppercased) | Public request ID (`WL-YYMMDD-12HEX`) |
| `owner` | `ObjectId` | `ref: 'User'`, `required: true` | Derived from authenticated `req.user._id` | Ownership & RBAC scope |
| `citizenName` | `String` | `required: true` | Trimmed, `2..100` chars | — |
| `mobile` | `String` | `required: true` | `/^[6-9]\d{9}$/` | 10-digit Indian mobile number |
| `email` | `String` | `required: true` | Trimmed, valid email, max `254` chars, lowercased | — |
| `city` | `String` | `required: true` | Trimmed, `2..80` chars | — |
| `address` | `String` | `required: true` | Trimmed, `8..300` chars | — |
| `pincode` | `String` | `required: true` | `/^\d{6}$/` | 6-digit postal code |
| `wasteCategory` | `String` | `required: true`, `enum` of 7 categories | Enum (`Dry Waste`, `Wet Waste`, `Plastic Waste`, `Paper Waste`, `Metal Waste`, `E-Waste`, `Hazardous Waste`) | Determines points multiplier |
| `weight` | `Number` | `required: true`, `min: 1`, `max: 5000` | Finite number `1..5000` (coerced from number or string) | Estimated weight in kg |
| `pickupDate` | `String` | `required: true` | `YYYY-MM-DD` (`z.string().date()`) | Preferred collection date |
| `remarks` | `String` | Optional | Trimmed, `0..500` chars, default `''` | Also used as optional input to `/api/classify` |
| `status` | `String` | `enum`, `default: 'Pending'` | `Pending` -> `Collector Assigned` -> `In Progress` -> `Completed` | Sequential transitions enforced by `canAdvance()` + atomic CAS |
| `points` | `Number` | `required: true`, `min: 0` | Computed server-side (`Math.round(weight * rate)`) | Credited on dashboard/leaderboard when `status === 'Completed'` |
| `photo` | `Object` | `select: false`, `{ _id: false }`, optional | Multer max 5 MB; Sharp verifies `jpeg`/`png`/`webp` (<= 16 MP), resizes <= `1600x1600`, converts to WebP | Embedded binary subdocument |
| `photo.data` | `Buffer` | `required: true` (when `photo` set) | — | WebP image bytes |
| `photo.mime` | `String` | `required: true`, `enum: ['image/webp']` | — | Always `image/webp` |
| `createdAt` | `Date` | Auto (`timestamps: true`) | — | Used for descending pagination sort |
| `updatedAt` | `Date` | Auto (`timestamps: true`) | — | Last update timestamp |

#### Points Multipliers (`rates` in `server/domain.js`)
- `Dry Waste`: 10 pts/kg
- `Wet Waste`: 6 pts/kg
- `Plastic Waste`: 14 pts/kg
- `Paper Waste`: 9 pts/kg
- `Metal Waste`: 16 pts/kg
- `E-Waste`: 22 pts/kg
- `Hazardous Waste`: 24 pts/kg

#### Indexes on `pickups`
| Index Name | Keys | Options | Purpose |
| --- | --- | --- | --- |
| `_id_` | `{ _id: 1 }` | Primary | Default ID & tie-breaker sort (`{ createdAt: -1, _id: -1 }`) |
| `id_1` | `{ id: 1 }` | `unique: true` | Fast lookup by public `WL-...` ID & uniqueness guarantee |
| `owner_1_createdAt_-1` | `{ owner: 1, createdAt: -1 }` | Compound | Citizen dashboard summary & paginated pickup list |
| `status_1_createdAt_-1` | `{ status: 1, createdAt: -1 }` | Compound | Status-filtered pickup lists & `Completed` leaderboard aggregation |

---

### 3. `contacts` (`Contact` model)

Stores public contact and support submissions from `POST /api/contact`.

| Field | Type | Mongoose Rules | API / Zod Validation (`server/domain.js`) | Notes |
| --- | --- | --- | --- | --- |
| `_id` | `ObjectId` | Auto-generated PK | — | — |
| `name` | `String` | `required: true` | Trimmed, `2..100` chars | — |
| `email` | `String` | `required: true` | Trimmed, valid email, max `254` chars, lowercased | — |
| `subject` | `String` | `required: true` | Trimmed, `2..150` chars | — |
| `message` | `String` | `required: true` | Trimmed, `10..2000` chars | — |
| `createdAt` | `Date` | Auto (`timestamps: true`) | — | — |
| `updatedAt` | `Date` | Auto (`timestamps: true`) | — | — |

#### Indexes on `contacts`
| Index Name | Keys | Options | Purpose |
| --- | --- | --- | --- |
| `_id_` | `{ _id: 1 }` | Primary | Default document ID |

---

## Database Query Map

| Module | Operation | Target Collection | Notes |
| --- | --- | --- | --- |
| `server/auth.js` | `User.findById(decoded.sub)` | `users` | Verifies active user on JWT auth & Socket.IO handshake |
| `server/auth.js` | `User.create(...)` | `users` | Registers citizen (`role` defaults to `'citizen'`) |
| `server/auth.js` | `User.findOne({ email }).select('+passwordHash')` | `users` | Authenticates login against bcrypt hash |
| `server/promote.js` | `User.updateOne({ email }, { role: 'collector' })` | `users` | CLI promotion of existing citizen to collector |
| `server/pickups.js` | `Pickup.aggregate` / `Pickup.countDocuments` | `pickups` | Paginated listing (`page`, `limit`, `status`) & detail lookup with `hasPhoto` projection |
| `server/pickups.js` | `Pickup.create(...)` | `pickups` | Creates pickup with generated `id`, `owner`, `points`, optional WebP `photo` |
| `server/pickups.js` | `Pickup.findOneAndUpdate` (edit) | `pickups` | Updates only when `{ id, owner, status: 'Pending' }` |
| `server/pickups.js` | `Pickup.findOneAndUpdate` (status) | `pickups` | Collector-only atomic transition `{ id, status: previous.status }` |
| `server/pickups.js` | `Pickup.findOneAndDelete` | `pickups` | Cancels only when `{ id, owner, status: 'Pending' }` |
| `server/pickups.js` | `Pickup.findOne(...).select('+photo')` | `pickups` | Streams WebP image buffer for authorized owner or collector |
| `server/app.js` | `Pickup.aggregate` (`/api/dashboard`) | `pickups` | Computes `completed`, `total`, `points`, and earned certificates for `req.user._id` |
| `server/app.js` | `Pickup.aggregate` + `$lookup` (`/api/leaderboard`) | `pickups`, `users` | Aggregates completed pickup points per owner, joins `users` for first name & city, escapes search regex, limits to 100 |
| `server/app.js` | `Contact.create(...)` | `contacts` | Persists validated contact submissions |
