# ☕ HotShot Caffeine — Backend API

Complete production-ready REST backend for the **HotShot Caffeine** React frontend.
Built with **Node.js + Express + MongoDB (Mongoose)** and includes every resource the
website uses: products, categories, orders, customers, messages, reviews, reports,
settings, promos, hero slides and the admin dashboard.

---

## ✅ What is included

| Feature | Details |
|---|---|
| Database | MongoDB database `hotshot_caffeine` |
| Models | Category, Product, Customer, Order, Message, Review, Report, Setting, Promo, HeroSlide |
| Auth | Admin PIN login + customer phone login (JWT) |
| Products | Full CRUD + filtering, search, featured, sorting, pagination |
| Orders | Checkout, server-side totals, promo validation, status workflow, my-orders |
| Messages | Contact form + admin inbox statuses |
| Reviews | Public submit, admin moderation/visibility |
| Reports | Live daily stats, close store & save report, reopen store |
| Settings | Store name, fees, tax, hours, admin PIN |
| Promos | HOTSHOT10, GOLD500, FREESHIP + admin CRUD |
| Dashboard | Today's sales, all-time sales, counts, recent orders, top products |
| Seed | Exact catalog from `src/data/products.js` |
| Security | Helmet, CORS, rate limit, validation, hashed admin PIN, JWT |

---

## 🚀 Quick start (Windows)

MongoDB is already prepared as a **portable server** (no admin required).

```powershell
cd backend

# 1. Start MongoDB (first time only if it is not running)
powershell -ExecutionPolicy Bypass -File scripts\start-mongodb.ps1

# 2. Install packages (already done)
npm install

# 3. Create/seed the database
npm run seed

# 4. Start the API
npm start
```

Or start everything with one command:

```powershell
powershell -ExecutionPolicy Bypass -File start-all.ps1
```

API: **http://localhost:5000/api**
Health: **http://localhost:5000/api/health**

Default admin PIN: **1234** (change it from the dashboard / `PUT /api/settings/pin`).

---

## 📁 Folder structure

```
backend/
├── server.js                  # HTTP server + graceful shutdown
├── start-all.ps1              # Start MongoDB + seed + API
├── package.json
├── .env                       # Local configuration
├── scripts/
│   ├── install-mongodb.ps1    # Portable MongoDB installer
│   ├── start-mongodb.ps1
│   └── stop-mongodb.ps1
├── docs/
│   ├── API.md                 # Full endpoint reference
│   └── FRONTEND_INTEGRATION.md
└── src/
    ├── app.js                 # Express app, CORS, helmet, rate limit
    ├── config/
    │   ├── env.js
    │   └── db.js
    ├── models/                # 10 Mongoose models
    ├── controllers/           # 11 controllers
    ├── routes/                # 11 route modules
    ├── middleware/            # auth, validation, errors
    ├── services/              # daily stats / report calculations
    ├── utils/                 # ApiError, helpers, response
    ├── data/catalog.js        # Catalog copied from the frontend
    ├── seed/seed.js           # Database seeder
    └── scripts/checkDb.js     # Database inspector
```

---

## ⚙️ Environment variables (`.env`)

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `5000` | API port |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/hotshot_caffeine` | Database connection |
| `JWT_SECRET` | dev secret | Sign JWT tokens — change in production |
| `JWT_EXPIRES_IN` | `7d` | Token lifetime |
| `ADMIN_PIN` | `1234` | Default PIN (only when settings are first created) |
| `CORS_ORIGIN` | `http://localhost:5173,...` | Allowed frontend origins |
| `RATE_LIMIT_MAX` | `500` | Requests per window |
| `CLOUDINARY_CLOUD_NAME` | — | Cloudinary cloud name (product image uploads) |
| `CLOUDINARY_API_KEY` | — | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | — | Cloudinary API secret |
| `CLOUDINARY_FOLDER` | `hotshot-caffeine/products` | Cloudinary folder for uploaded images |

### Using a MongoDB Atlas cluster

1. Create a cluster at [cloud.mongodb.com](https://cloud.mongodb.com).
2. Add your IP under **Network Access** and create a database user.
3. Copy the connection string and set it in `backend/.env`:

```
MONGODB_URI=mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/hotshot_caffeine?retryWrites=true&w=majority
```

4. Run `npm run seed` once to create the categories/products/settings in the cluster.
5. `npm run db:check` and `npm run smoke` confirm everything is stored remotely.

### Cloudinary product image uploads

1. Create a free account at [cloudinary.com](https://cloudinary.com).
2. Open **Settings → API Keys** and copy the cloud name, API key and API secret.
3. Paste them into `backend/.env`.
4. Restart the backend. `GET /api/uploads/status` should return `configured: true`.
5. In the admin dashboard open **Products → Add/Edit Product**, choose an image file and press
   **Upload**. The file goes to Cloudinary and the returned `secure_url` is saved on the product.

---

## 🗄️ Database collections

When the seed finishes, these collections exist in **`hotshot_caffeine`**:

| Collection | Contents |
|---|---|
| `categories` | 7 menu categories |
| `products` | 56 menu items (all images, prices, badges, kcal) |
| `reviews` | 3 default customer reviews |
| `heroslides` | 5 home page hero slides |
| `promos` | HOTSHOT10, GOLD500, FREESHIP |
| `settings` | Store configuration + hashed admin PIN |
| `customers` | Created automatically on customer login |
| `orders` | Created by checkout |
| `messages` | Created by contact form |
| `reports` | Created when the store is closed / report saved |

Check everything:

```powershell
npm run db:check
```

---

## 🔐 Authentication

### Admin

```http
POST /api/auth/admin/login
Content-Type: application/json

{ "pin": "1234" }
```

Use the returned token:

```http
Authorization: Bearer <token>
```

### Customer (phone-first login used by the website)

```http
POST /api/auth/customer/login
Content-Type: application/json

{ "phone": "+92 300 1234567", "name": "Kamran Sheikh" }
```

---

## 🧩 Frontend compatibility

The API data shapes are intentionally identical to the existing React contexts:

| Frontend function | API |
|---|---|
| `loginAdmin(pin)` | `POST /api/auth/admin/login` |
| `loginCustomer({phone,name})` | `POST /api/auth/customer/login` |
| `addProduct` | `POST /api/products` |
| `updateProduct` | `PUT /api/products/:id` |
| `deleteProduct` | `DELETE /api/products/:id` |
| `addOrder` / `placeOrder` | `POST /api/orders` |
| `updateOrderStatus` | `PATCH /api/orders/:id/status` |
| `addMessage` | `POST /api/messages` |
| `updateMessageStatus` | `PATCH /api/messages/:id/status` |
| `addReview` | `POST /api/reviews` |
| `updateReview` | `PUT /api/reviews/:id` |
| `deleteReview` | `DELETE /api/reviews/:id` |
| `getDailyStats` | `GET /api/reports/daily?date=YYYY-MM-DD` |
| `closeStoreAndSaveReport` | `POST /api/reports/close-store` |
| `openStore` | `POST /api/reports/open-store` |
| `deleteReport` | `DELETE /api/reports/:id` |
| `updateSettings` | `PUT /api/settings` |
| `applyPromo` | `POST /api/promos/validate` |

See [`docs/FRONTEND_INTEGRATION.md`](docs/FRONTEND_INTEGRATION.md) for code examples.

---

## 📲 WhatsApp order alerts

Every new order is sent to the owner's WhatsApp with the customer name, the
phone number used to log in, delivery address, items and totals.

Set the owner number in **Admin → Dashboard → Store contact & WhatsApp** (this
number is also shown in the website footer).

To enable automatic delivery, choose one provider in `.env` and restart:

```env
# Free personal WhatsApp (CallMeBot)
WHATSAPP_PROVIDER=callmebot
CALLMEBOT_PHONE=+92 300 1234567
CALLMEBOT_API_KEY=your_api_key

# OR WhatsApp Cloud API (Meta)
WHATSAPP_PROVIDER=meta
META_WHATSAPP_TOKEN=your_token
META_WHATSAPP_PHONE_NUMBER_ID=your_phone_number_id
META_WHATSAPP_RECIPIENT=+92 300 1234567
```

For CallMeBot, first send `I allow callmebot to send me messages` on WhatsApp to
`+34 644 51 95 23` and it replies with your API key. With
`WHATSAPP_PROVIDER=console` the order is only printed in the server log.

Orders can also be re-sent manually from **Admin → Orders → WhatsApp**.

---

## 📜 npm scripts

| Command | Action |
|---|---|
| `npm start` | Start API |
| `npm run dev` | Start API with nodemon |
| `npm run seed` | Seed/update catalog data |
| `npm run seed:fresh` | Drop all collections then seed |
| `npm run db:check` | Show collections, counts and indexes |
| `npm run check` | Verify all models/routes/controllers import cleanly |
| `npm run smoke` | End-to-end API test (19 checks, auto-cleans test data) |

---

## 🛠 Troubleshooting

**MongoDB not running**

```powershell
powershell -ExecutionPolicy Bypass -File scripts\start-mongodb.ps1
```

If `mongod.exe` is missing:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\install-mongodb.ps1
```

**Port 5000 already in use** — change `PORT` in `.env`.

**Reset the whole database** — `npm run seed:fresh` (⚠️ deletes orders/messages too).

**Forgot admin PIN** — set `ADMIN_PIN` in `.env`, delete the `settings` document, then run `npm run seed`. Or update `adminPinHash` directly through a seed run on a fresh DB.

**Frontend CORS error** — add your frontend URL to `CORS_ORIGIN` in `.env` (comma separated).
