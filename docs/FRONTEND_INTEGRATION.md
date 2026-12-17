# Frontend → Backend Integration Guide

This backend was designed to be a drop-in replacement for the localStorage logic in
`src/context/StoreContext.jsx` and `src/context/CartContext.jsx`.
Every existing UI field is supported.

Below is a practical migration recipe if/when you want the React app to use the API
instead of localStorage.

---

## 1. Create an API helper

`src/api/client.js`

```js
const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

function getToken() {
  return localStorage.getItem('hotshot-token') || '';
}

export async function api(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
      ...(options.headers || {}),
    },
    ...options,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.success === false) {
    throw new Error(json.message || `Request failed (${res.status})`);
  }
  return json.data;
}
```

Add to `.env` in the project root:

```
VITE_API_URL=http://localhost:5000/api
```

---

## 2. Admin login

```js
const { token, settings } = await api('/auth/admin/login', {
  method: 'POST',
  body: { pin },
});
localStorage.setItem('hotshot-token', token);
setAdminAuthed(true);
```

Admin-only calls automatically send the token through `api()`.

---

## 3. Customer login (phone only)

```js
const { token, customer } = await api('/auth/customer/login', {
  method: 'POST',
  body: { phone, name },
});
localStorage.setItem('hotshot-token', token);
setCustomer(customer);
```

---

## 4. Load the catalog

```js
const [{ products }, { categories }] = await Promise.all([
  api('/products?limit=500'),
  api('/categories?withCounts=true'),
]);
```

`GET /api/products` returns exactly the fields already used by `ProductCard`,
`Menu`, `Home`, `ProductModal`, etc.

Featured products for the home page:

```js
const { products } = await api('/products?featured=true');
```

---

## 5. Place an order (Checkout.jsx)

The cart already produces the right items array. Send it directly:

```js
const { order } = await api('/orders', {
  method: 'POST',
  body: {
    items,
    customer: {
      name: `${form.firstName} ${form.lastName}`,
      email: form.email,
      phone: form.phone,
      address,
      city: form.city,
      notes: form.notes,
      deliveryType: form.deliveryType,
      payment: paymentLabel,
    },
    promo: promo?.code || null,
    source: 'website',
  },
});

navigate(`/order-success?id=${order.id}`);
```

The backend recalculates subtotal, discount, GST, delivery and total — you do not
need to send `totals`.

Load the customer's orders:

```js
const { orders } = await api(`/orders/my?phone=${encodeURIComponent(customer.phone)}`);
```

---

## 6. Contact form (Contact.jsx)

```js
await api('/messages', {
  method: 'POST',
  body: {
    name: form.name,
    email: form.email,
    phone: form.phone,
    subject: form.subject,
    message: form.message,
    source: 'contact-page',
  },
});
```

---

## 7. Reviews page

```js
const { reviews } = await api('/reviews'); // approved only

await api('/reviews', {
  method: 'POST',
  body: { name, role, text, rating },
});
```

Admin moderation:

```js
await api(`/reviews/${id}`, { method: 'PUT', body: payload });
await api(`/reviews/${id}/approval`, { method: 'PATCH', body: { approved } });
await api(`/reviews/${id}`, { method: 'DELETE' });
```

---

## 8. Admin dashboard

```js
const stats = await api('/dashboard/stats');
// stats.today.sales, stats.counts.pendingOrders, stats.today.topProducts ...
```

Poll every 30–60 seconds if you want live updates.

---

## 9. Reports & close store

```js
// Live stats for a date
const { report } = await api(`/reports/daily?date=${date}`);

// Close store + save report (Dashboard / ReportsAdmin)
const { report: saved, settings } =
  await api('/reports/close-store', {
    method: 'POST',
    body: { date, note },
  });

// Reopen
await api('/reports/open-store', { method: 'POST' });

// Saved reports
const { reports } = await api('/reports');
await api(`/reports/${id}`, { method: 'DELETE' });
```

---

## 10. Settings & PIN

```js
await api('/settings', {
  method: 'PUT',
  body: { storeName, deliveryFee, freeDeliveryAt, taxRate, storeOpen },
});

await api('/settings/pin', {
  method: 'PUT',
  body: { currentPin: oldPin, newPin: newPin },
});
```

---

## 11. Promo codes

```js
try {
  const { promo, discount } = await api('/promos/validate', {
    method: 'POST',
    body: { code, subtotal },
  });
  applyPromo(promo, discount);
} catch (error) {
  showToast(error.message, 'error');
}
```

Default seeded codes: `HOTSHOT10`, `GOLD500`, `FREESHIP`.

---

## 12. Products admin

```js
await api('/products', { method: 'POST', body: payload });
await api(`/products/${id}`, { method: 'PUT', body: payload });
await api(`/products/${id}`, { method: 'DELETE' });
```

---

## 12a. Cloudinary image upload (Products admin)

The admin dashboard uploads the chosen image file to the backend, and the backend uploads it
to Cloudinary using the API secret (never exposed to the browser).

```js
// multipart/form-data — the browser sends the File object
async function uploadProductImage(file) {
  const form = new FormData();
  form.append('image', file);

  const res = await fetch(
    `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/uploads/image`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` }, // no Content-Type header
      body: form,
    },
  );

  const json = await res.json();
  if (!res.ok || json.success === false) throw new Error(json.message);
  return json.data.url; // secure_url → save on product.image
}

// then
const url = await uploadProductImage(file);
await api('/products', { method: 'POST', body: { ...payload, image: url } });
```

`GET /uploads/status` returns `{ configured: true|false }` so the admin UI can warn when the
Cloudinary keys are missing from `backend/.env`.

---

## Mapping cheat-sheet

| StoreContext | API call |
|---|---|
| `products` / `categories` | `GET /products`, `GET /categories` |
| `addProduct` | `POST /products` |
| `updateProduct` | `PUT /products/:id` |
| `deleteProduct` | `DELETE /products/:id` |
| `addOrder` | `POST /orders` |
| `updateOrderStatus` | `PATCH /orders/:id/status` |
| `deleteOrder` | `DELETE /orders/:id` |
| `messages` | `GET /messages` |
| `addMessage` | `POST /messages` |
| `updateMessageStatus` | `PATCH /messages/:id/status` |
| `deleteMessage` | `DELETE /messages/:id` |
| `reviews` | `GET /reviews` |
| `addReview` | `POST /reviews` |
| `updateReview` | `PUT /reviews/:id` |
| `deleteReview` | `DELETE /reviews/:id` |
| `getDailyStats` | `GET /reports/daily?date=` |
| `closeStoreAndSaveReport` | `POST /reports/close-store` |
| `openStore` | `POST /reports/open-store` |
| `deleteReport` | `DELETE /reports/:id` |
| `settings` | `GET /settings` |
| `updateSettings` | `PUT /settings` |
| `loginAdmin` | `POST /auth/admin/login` |
| `loginCustomer` | `POST /auth/customer/login` |

> Tip: keep `localStorage` as an offline cache and hydrate from the API on mount.
> That gives instant page loads plus real multi-device persistence.
