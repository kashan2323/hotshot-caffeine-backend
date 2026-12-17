# MongoDB Database — `hotshot_caffeine`

Connection string:

```
mongodb://127.0.0.1:27017/hotshot_caffeine
```

Data is stored at `%LOCALAPPDATA%\MongoDB\data` (portable MongoDB, no admin rights).

Inspect with:

```powershell
npm run db:check
```

---

## Collections overview

| Collection | Purpose | Approx. seed count |
|---|---|---|
| `categories` | Menu categories | 7 |
| `products` | Menu items | 56 |
| `reviews` | Testimonials | 3 |
| `heroslides` | Home hero banners | 5 |
| `promos` | Discount codes | 3 |
| `settings` | Store singleton | 1 |
| `customers` | Phone-based customers | 0 (grows) |
| `orders` | Checkout orders | 0 (grows) |
| `messages` | Contact form inbox | 0 (grows) |
| `reports` | Daily closing reports | 0 (grows) |

---

## `categories`

```json
{
  "_id": "ObjectId",
  "id": "hot-coffee",
  "name": "Hot Coffees",
  "short": "Hot Coffee",
  "tagline": "Slow-brewed, bold & comforting",
  "image": "https://images.unsplash.com/...",
  "order": 0,
  "active": true,
  "createdAt": "2026-12-12T...",
  "updatedAt": "2026-12-12T..."
}
```

Indexes: `id` (unique), `order`.

---

## `products`

```json
{
  "_id": "ObjectId",
  "id": "hc-1",
  "name": "Signature Espresso",
  "category": "hot-coffee",
  "price": 450,
  "desc": "A double shot of our house-blend arabica with a thick, golden crema.",
  "image": "https://images.unsplash.com/...",
  "rating": 4.9,
  "reviews": 212,
  "kcal": 5,
  "badge": "Best Seller",
  "featured": true,
  "available": true,
  "order": 0,
  "createdAt": "2026-12-12T...",
  "updatedAt": "2026-12-12T..."
}
```

Indexes:

- `id` (unique)
- `category + featured`
- text index on `name`, `desc`, `badge`

---

## `customers`

Created automatically on the first login or first order with a phone number.

```json
{
  "_id": "ObjectId",
  "phone": "+92 300 1234567",
  "name": "Kamran Sheikh",
  "email": "kamran@example.com",
  "addresses": [
    {
      "label": "Home",
      "address": "House 1, Street 2, Gulberg III",
      "city": "Lahore",
      "area": "Gulberg",
      "isDefault": true
    }
  ],
  "totalOrders": 3,
  "totalSpent": 6450,
  "lastLoginAt": "2026-12-12T...",
  "lastOrderAt": "2026-12-12T...",
  "createdAt": "2026-12-12T...",
  "updatedAt": "2026-12-12T..."
}
```

Indexes: `phone` (unique).

---

## `orders`

```json
{
  "_id": "ObjectId",
  "id": "HSC-483920",
  "customer": {
    "name": "Kamran Sheikh",
    "email": "kamran@example.com",
    "phone": "+92 300 1234567",
    "address": "House 1, Street 2, Gulberg III, Lahore",
    "city": "Lahore",
    "notes": "Less sugar",
    "deliveryType": "delivery",
    "payment": "Cash on delivery"
  },
  "items": [
    {
      "key": "hc-1-Regular",
      "id": "hc-1",
      "name": "Signature Espresso",
      "category": "hot-coffee",
      "image": "https://...",
      "size": "Regular",
      "price": 450,
      "qty": 2
    }
  ],
  "totals": {
    "subtotal": 900,
    "discount": 90,
    "tax": 41,
    "delivery": 149,
    "total": 1000,
    "cartCount": 2
  },
  "promo": "HOTSHOT10",
  "status": "pending",
  "statusHistory": [
    { "status": "pending", "at": "2026-12-12T...", "note": "" },
    { "status": "preparing", "at": "2026-12-12T...", "note": "Kitchen started" }
  ],
  "source": "website",
  "adminNote": "",
  "createdAt": "2026-12-12T...",
  "updatedAt": "2026-12-12T..."
}
```

Statuses: `pending → preparing → ready → delivered` or `cancelled`.

Indexes: `id` (unique), `status`, `createdAt`, `customer.phone`, text search.

---

## `messages`

```json
{
  "_id": "ObjectId",
  "id": "msg-lx3k2-a8f1",
  "name": "Ayesha Khan",
  "email": "ayesha@example.com",
  "phone": "+92 300 0000000",
  "subject": "Catering & events",
  "message": "Can you cater a 50 person event?",
  "source": "contact-page",
  "status": "new",
  "reply": "",
  "repliedAt": null,
  "createdAt": "2026-12-12T...",
  "updatedAt": "2026-12-12T..."
}
```

Statuses: `new`, `read`, `replied`, `archived`.

Indexes: `id` (unique), `status`, `createdAt`.

---

## `reviews`

```json
{
  "_id": "ObjectId",
  "id": "rev-1",
  "name": "Ayesha Khan",
  "role": "Coffee lover",
  "text": "The Caramel Gold Latte is unreal...",
  "rating": 5,
  "initials": "AK",
  "productId": "",
  "approved": true,
  "date": "2026-12-12T...",
  "createdAt": "2026-12-12T...",
  "updatedAt": "2026-12-12T..."
}
```

Indexes: `id` (unique), `approved`.

---

## `reports`

One document per saved day (`date` unique).

```json
{
  "_id": "ObjectId",
  "id": "rep-lx3k2-a8f1",
  "date": "2026-12-12",
  "note": "Good day, 2 cancelled orders.",
  "sales": 15400,
  "subtotal": 14000,
  "discount": 500,
  "tax": 675,
  "delivery": 1225,
  "totalOrders": 12,
  "deliveredCount": 10,
  "cancelledCount": 2,
  "itemsSold": 31,
  "avgOrder": 1540,
  "byCategory": { "hot-coffee": 4200, "shakes": 3100 },
  "topProducts": [
    { "name": "Signature Espresso", "qty": 6, "revenue": 2700 }
  ],
  "ordersSnapshot": [
    {
      "id": "HSC-483920",
      "total": 1000,
      "status": "delivered",
      "customer": "Kamran Sheikh",
      "itemsCount": 2,
      "createdAt": "2026-12-12T..."
    }
  ],
  "savedBy": "admin",
  "createdAt": "2026-12-12T...",
  "updatedAt": "2026-12-12T..."
}
```

Indexes: `id` (unique), `date` (unique).

---

## `settings`

Singleton document (`key: "store"`). The admin PIN is stored as a **bcrypt hash**
in `adminPinHash` and is never returned by the API.

```json
{
  "_id": "ObjectId",
  "key": "store",
  "storeName": "HotShot Caffeine",
  "storeOpen": true,
  "deliveryFee": 149,
  "freeDeliveryAt": 2500,
  "taxRate": 5,
  "currency": "Rs",
  "phone": "+92 300 1234567",
  "address": "24-C, MM Alam Road, Gulberg III, Lahore",
  "email": "hello@hotshotcaffeine.com",
  "openingHours": "Mon – Sun · 8:00 AM – 2:00 AM",
  "adminPinHash": "$2a$10$...",
  "lastClosedAt": null,
  "createdAt": "2026-12-12T...",
  "updatedAt": "2026-12-12T..."
}
```

Indexes: `key` (unique).

---

## `promos`

```json
{
  "_id": "ObjectId",
  "code": "HOTSHOT10",
  "type": "percent",
  "value": 10,
  "label": "10% off your order",
  "minSubtotal": 0,
  "active": true,
  "usageCount": 0,
  "expiresAt": null,
  "createdAt": "2026-12-12T...",
  "updatedAt": "2026-12-12T..."
}
```

`type`: `percent` | `flat` | `shipping`.

Indexes: `code` (unique).

Seed codes:

| Code | Type | Value | Minimum |
|---|---|---|---|
| `HOTSHOT10` | percent | 10% | Rs 0 |
| `GOLD500` | flat | Rs 500 | Rs 3,000 |
| `FREESHIP` | shipping | Free delivery | Rs 0 |

---

## `heroslides`

```json
{
  "_id": "ObjectId",
  "id": 1,
  "kicker": "Welcome to HotShot Caffeine",
  "title": "Bold Coffee.",
  "accent": "Golden Moments.",
  "text": "Small-batch beans, velvety micro-foam...",
  "image": "https://...",
  "tag": "Best Seller",
  "name": "Signature Espresso",
  "price": "Rs 450",
  "cta": "/menu?cat=hot-coffee",
  "order": 0,
  "active": true,
  "createdAt": "2026-12-12T...",
  "updatedAt": "2026-12-12T..."
}
```

Indexes: `id` (unique).

---

## Relationships

```
Category.id  ←── Product.category
Product.id   ←── Order.items[].id
Product.id   ←── Review.productId (optional)
Customer.phone ←── Order.customer.phone
Promo.code   ←── Order.promo
Order        ──► Report.ordersSnapshot (daily snapshot)
```
