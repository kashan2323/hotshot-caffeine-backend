# HotShot Caffeine — API Reference

Base URL: `http://localhost:5000/api`

All responses use this envelope:

```json
{
  "success": true,
  "message": "OK",
  "data": {}
}
```

Paginated endpoints also include:

```json
{
  "pagination": {
    "total": 56,
    "page": 1,
    "limit": 100,
    "totalPages": 1,
    "hasNextPage": false,
    "hasPrevPage": false
  }
}
```

Errors:

```json
{
  "success": false,
  "message": "Validation failed.",
  "details": [{ "field": "price", "message": "Price must be a number." }]
}
```

Auth headers:

```
Authorization: Bearer <JWT>
```

Admin token comes from `POST /api/auth/admin/login`.
Customer token comes from `POST /api/auth/customer/login`.

| Status | Meaning |
|---|---|
| 200 | OK |
| 201 | Created |
| 400 | Validation / bad request |
| 401 | Missing or invalid token |
| 403 | Wrong role / not allowed |
| 404 | Not found |
| 409 | Duplicate record |
| 429 | Rate limited |
| 500 | Server error |

---

## Health

### `GET /api/health`

```json
{
  "success": true,
  "message": "HotShot Caffeine API is healthy.",
  "data": {
    "status": "ok",
    "uptime": 42,
    "environment": "development",
    "database": {
      "state": "connected",
      "host": "127.0.0.1",
      "database": "hotshot_caffeine"
    },
    "timestamp": "2026-12-12T10:00:00.000Z"
  }
}
```

---

## Auth

### `POST /api/auth/admin/login`

Body:

```json
{ "pin": "1234" }
```

Response `data`:

```json
{
  "token": "eyJhbGciOi...",
  "admin": { "role": "admin" },
  "settings": { "storeName": "HotShot Caffeine", "storeOpen": true }
}
```

### `GET /api/auth/admin/me` 🔒 admin

Returns admin identity and current settings.

### `POST /api/auth/customer/login`

Body:

```json
{
  "phone": "+92 300 1234567",
  "name": "Kamran Sheikh",
  "email": "kamran@example.com"
}
```

`name` is required only when the phone is new. Response:

```json
{
  "token": "eyJhbGciOi...",
  "customer": {
    "_id": "…",
    "phone": "+92 300 1234567",
    "name": "Kamran Sheikh",
    "totalOrders": 0,
    "totalSpent": 0
  }
}
```

### `GET /api/auth/customer/me` 🔒 customer

### `PATCH /api/auth/customer/me` 🔒 customer

Body (any):

```json
{
  "name": "Kamran Sheikh",
  "email": "new@example.com",
  "addresses": [
    { "label": "Home", "address": "House 1, Street 2", "city": "Lahore", "isDefault": true }
  ]
}
```

---

## Categories

### `GET /api/categories`

Query: `active=true|false`, `withCounts=true`, `includeInactive=true` (admin).

Response `data.categories`:

```json
[
  {
    "_id": "…",
    "id": "hot-coffee",
    "name": "Hot Coffees",
    "short": "Hot Coffee",
    "tagline": "Slow-brewed, bold & comforting",
    "image": "https://images.unsplash.com/...",
    "order": 0,
    "active": true,
    "productCount": 8
  }
]
```

### `GET /api/categories/:id`

`:id` can be the slug (`hot-coffee`) or Mongo `_id`.

### `POST /api/categories` 🔒 admin

```json
{
  "id": "desserts",
  "name": "Desserts",
  "short": "Dessert",
  "tagline": "Something sweet",
  "image": "https://...",
  "order": 7
}
```

### `PUT /api/categories/:id` 🔒 admin

```json
{ "name": "Desserts & Cakes", "active": true }
```

### `DELETE /api/categories/:id` 🔒 admin

Blocked when products still use the category.

---

## Products

### `GET /api/products`

Query parameters:

| Param | Example | Notes |
|---|---|---|
| `category` | `cold-coffee` | `all` returns everything |
| `featured` | `true` | Home page featured |
| `available` | `true` | Hide unavailable items |
| `q` | `mocha` | Name/description/badge search |
| `sort` | `price_asc` | `newest`, `oldest`, `price_asc`, `price_desc`, `rating`, `name`, `order` |
| `page` | `1` | Default 1 |
| `limit` | `100` | Default 100, max 500 |

Response `data.products` uses the exact frontend shape:

```json
[
  {
    "id": "hc-1",
    "name": "Signature Espresso",
    "category": "hot-coffee",
    "price": 450,
    "desc": "A double shot of our house-blend arabica...",
    "image": "https://...",
    "rating": 4.9,
    "reviews": 212,
    "kcal": 5,
    "badge": "Best Seller",
    "featured": true,
    "available": true
  }
]
```

### `GET /api/products/:id`

`:id` can be `hc-1` or Mongo `_id`.

### `GET /api/products/meta/summary` 🔒 admin

```json
{
  "total": 56,
  "featured": 14,
  "outOfStock": 0,
  "byCategory": [{ "category": "hot-coffee", "count": 8 }]
}
```

### `POST /api/products` 🔒 admin

```json
{
  "id": "hc-9",
  "name": "Golden Honey Latte",
  "category": "hot-coffee",
  "price": 690,
  "desc": "Espresso, honey and velvet milk.",
  "image": "https://...",
  "rating": 4.8,
  "reviews": 0,
  "kcal": 180,
  "badge": "New",
  "featured": false,
  "available": true
}
```

`id` is optional — if omitted the server generates one.

### `PUT /api/products/:id` 🔒 admin

Same fields as create. Unknown fields are ignored.

### `PATCH /api/products/:id` 🔒 admin

Partial update — send only fields you want to change.

### `DELETE /api/products/:id` 🔒 admin

```json
{ "success": true, "message": "Product deleted.", "data": { "id": "hc-9" } }
```

---

## Orders

### `POST /api/orders` — public checkout

```json
{
  "items": [
    {
      "id": "hc-1",
      "name": "Signature Espresso",
      "category": "hot-coffee",
      "image": "https://...",
      "size": "Regular",
      "price": 450,
      "qty": 2,
      "key": "hc-1-Regular"
    }
  ],
  "customer": {
    "name": "Kamran Sheikh",
    "email": "kamran@example.com",
    "phone": "+92 300 1234567",
    "address": "House 1, Street 2, Gulberg III",
    "city": "Lahore",
    "notes": "Less sugar",
    "deliveryType": "delivery",
    "payment": "Cash on delivery"
  },
  "promo": "HOTSHOT10",
  "source": "website"
}
```

The server recalculates all totals from settings and the promo collection:

```json
{
  "totals": {
    "subtotal": 900,
    "discount": 90,
    "tax": 41,
    "delivery": 149,
    "total": 1000,
    "cartCount": 2
  }
}
```

Response `data.order` includes `id` (e.g. `HSC-483920`), `status: "pending"`, `statusHistory`, `createdAt`.

### `GET /api/orders/my` — customer

Provide a customer token **or** `?phone=`:

```
GET /api/orders/my?phone=+92 300 1234567
```

### `GET /api/orders/:id` — owner or admin

Provide a customer token or `?phone=` unless you are admin.

### `GET /api/orders` 🔒 admin

Query:

| Param | Example |
|---|---|
| `status` | `pending`, `preparing`, `ready`, `delivered`, `cancelled`, `all` |
| `q` | order id, name, phone, email |
| `date` | `2026-12-12` |
| `from` / `to` | `2026-12-01`, `2026-12-31` |
| `sort` | `newest`, `oldest`, `total_desc`, `total_asc` |
| `page`, `limit` | pagination |

Response also contains `data.counts`:

```json
{ "pending": 3, "preparing": 1, "ready": 0, "delivered": 20, "cancelled": 2 }
```

### `PATCH /api/orders/:id/status` 🔒 admin

```json
{ "status": "preparing", "note": "Kitchen started" }
```

Allowed statuses: `pending`, `preparing`, `ready`, `delivered`, `cancelled`.

### `PATCH /api/orders/:id` 🔒 admin

Update `adminNote` or correct customer fields.

### `DELETE /api/orders/:id` 🔒 admin

### `DELETE /api/orders/cancelled?before=YYYY-MM-DD` 🔒 admin

Deletes cancelled orders older than the date.

---

## Messages (Contact form)

### `POST /api/messages` — public

```json
{
  "name": "Ayesha Khan",
  "email": "ayesha@example.com",
  "phone": "+92 300 0000000",
  "subject": "Catering & events",
  "message": "Can you cater a 50 person event?",
  "source": "contact-page"
}
```

### `GET /api/messages` 🔒 admin

Query: `status` (`new`, `read`, `replied`, `archived`, `all`), `q`, `page`, `limit`.

### `GET /api/messages/:id` 🔒 admin

### `PATCH /api/messages/:id/status` 🔒 admin

```json
{ "status": "replied", "reply": "Thanks! We will call you today." }
```

### `DELETE /api/messages/:id` 🔒 admin

---

## Reviews

### `GET /api/reviews` — public

Returns approved reviews only. Admin with `?all=true` sees every review.

Query: `productId`, `approved=true|false`.

### `GET /api/reviews/:id`

### `POST /api/reviews` — public

```json
{
  "name": "Ayesha Khan",
  "role": "Coffee lover",
  "text": "The Caramel Gold Latte is unreal!",
  "rating": 5,
  "productId": "hc-3"
}
```

New reviews are auto-approved (matching the current website behaviour).

### `PUT /api/reviews/:id` 🔒 admin

```json
{ "name": "Ayesha Khan", "role": "Coffee lover", "text": "Updated text", "rating": 5 }
```

### `PATCH /api/reviews/:id/approval` 🔒 admin

```json
{ "approved": false }
```

Omit `approved` to toggle.

### `DELETE /api/reviews/:id` 🔒 admin

---

## Reports & Store control

### `GET /api/reports/daily?date=2026-12-12` 🔒 admin

Live statistics for a day (same calculation as `getDailyStats` in the frontend):

```json
{
  "report": {
    "date": "2026-12-12",
    "totalOrders": 12,
    "deliveredCount": 10,
    "cancelledCount": 2,
    "sales": 15400,
    "subtotal": 14000,
    "discount": 500,
    "tax": 675,
    "delivery": 1225,
    "itemsSold": 31,
    "avgOrder": 1540,
    "byCategory": { "hot-coffee": 4200, "shakes": 3100 },
    "topProducts": [{ "name": "Signature Espresso", "qty": 6, "revenue": 2700 }],
    "orders": []
  }
}
```

### `GET /api/reports` 🔒 admin

Saved reports, newest first.

### `GET /api/reports/:id` 🔒 admin

`:id` can be report id (`rep-...`) or `date` (`2026-12-12`).

### `GET /api/reports/dates` 🔒 admin

Dates that have saved reports.

### `POST /api/reports/close-store` 🔒 admin

Saves/updates the report and closes the store.

```json
{ "date": "2026-12-12", "note": "Good day, 2 cancelled orders." }
```

`date` is optional (defaults to today). Response contains the saved `report` and updated `settings`.

### `POST /api/reports/open-store` 🔒 admin

Reopens the store.

### `DELETE /api/reports/:id` 🔒 admin

---

## Settings

### `GET /api/settings` — public

Returns store name, open status, fees, tax rate, contact details. Never returns the PIN hash.

### `PUT /api/settings` 🔒 admin

```json
{
  "storeName": "HotShot Caffeine",
  "storeOpen": true,
  "deliveryFee": 149,
  "freeDeliveryAt": 2500,
  "taxRate": 5,
  "currency": "Rs",
  "phone": "+92 300 1234567",
  "address": "24-C, MM Alam Road, Gulberg III, Lahore",
  "email": "hello@hotshotcaffeine.com",
  "openingHours": "Mon – Sun · 8:00 AM – 2:00 AM"
}
```

### `PUT /api/settings/pin` 🔒 admin

```json
{ "currentPin": "1234", "newPin": "5678" }
```

`currentPin` is optional but recommended. `newPin` must be at least 4 characters.

### `POST /api/settings/store/open` 🔒 admin

### `POST /api/settings/store/close` 🔒 admin

---

## Promos

### `POST /api/promos/validate` — public

```json
{ "code": "HOTSHOT10", "subtotal": 1200 }
```

Response:

```json
{
  "promo": { "code": "HOTSHOT10", "type": "percent", "value": 10, "label": "10% off your order" },
  "discount": 120,
  "freeShipping": false
}
```

### `GET /api/promos`

Active promos. Admin can pass `?all=true`.

### `POST /api/promos` 🔒 admin

```json
{
  "code": "WEEKEND15",
  "type": "percent",
  "value": 15,
  "label": "15% off weekends",
  "minSubtotal": 1000,
  "active": true,
  "expiresAt": "2027-01-31T23:59:59.000Z"
}
```

`type`: `percent`, `flat`, `shipping`.

### `PUT /api/promos/:id` 🔒 admin

### `DELETE /api/promos/:id` 🔒 admin

---

## Dashboard

### `GET /api/dashboard/stats` 🔒 admin

```json
{
  "today": {
    "date": "2026-12-12",
    "sales": 15400,
    "totalOrders": 12,
    "deliveredCount": 10,
    "cancelledCount": 2,
    "itemsSold": 31,
    "avgOrder": 1540,
    "byCategory": {},
    "topProducts": []
  },
  "allTime": { "sales": 240500, "orders": 190 },
  "counts": {
    "products": 56,
    "totalOrders": 190,
    "pendingOrders": 3,
    "messages": 24,
    "newMessages": 2,
    "reviews": 18,
    "visibleReviews": 15,
    "customers": 88
  }
}
```

### `GET /api/dashboard/recent-orders?limit=6` 🔒 admin

### `GET /api/dashboard/top-products?date=2026-12-12` 🔒 admin

---

## Hero slides

### `GET /api/hero-slides`

Active slides sorted by `order`. Admin `?all=true` sees every slide.

### `POST /api/hero-slides` 🔒 admin

```json
{
  "id": 6,
  "kicker": "New Season",
  "title": "Warm Up",
  "accent": "With Gold.",
  "text": "New winter drinks are here.",
  "image": "https://...",
  "tag": "New",
  "name": "Honey Latte",
  "price": "Rs 690",
  "cta": "/menu?cat=hot-coffee",
  "order": 5,
  "active": true
}
```

### `PUT /api/hero-slides/:id` 🔒 admin

`:id` is the numeric slide id.

### `DELETE /api/hero-slides/:id` 🔒 admin

## Uploads (Cloudinary)

Product images are uploaded from the admin dashboard. The browser sends the file to this
backend, the backend uploads it to Cloudinary with the API secret, and returns the secure URL
to store in `product.image`.

Required environment variables in `backend/.env`:

```
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
CLOUDINARY_FOLDER=hotshot-caffeine/products
```

### `GET /api/uploads/status` 🔒 admin

Returns `{ "configured": true|false, "provider": "cloudinary" }`.

### `POST /api/uploads/image` 🔒 admin

`multipart/form-data`, field name `image`. Max 8 MB. Allowed: JPG, PNG, WebP, AVIF, GIF.

```json
{
  "success": true,
  "message": "Image uploaded to Cloudinary.",
  "data": {
    "url": "https://res.cloudinary.com/.../image/upload/v.../hotshot-caffeine/products/xyz.jpg",
    "publicId": "hotshot-caffeine/products/xyz",
    "width": 1200,
    "height": 900,
    "format": "jpg",
    "bytes": 184320
  }
}
```

Errors:

| Status | Meaning |
|---|---|
| 400 | No file / not an image / file too large |
| 401 | Missing or invalid admin token |
| 502 | Cloudinary upload failed |
| 503 | Cloudinary credentials are not configured |

## Frontend checkout flow

1. `POST /api/orders` with `{ items, customer, promo }` — the server calculates all totals.
2. Store the returned `data.order` (contains `id`, `totals`, `status`, `createdAt`).
3. `GET /api/orders/my` (customer token or `?phone=`) to show order history.

