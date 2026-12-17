/**
 * End-to-end smoke test for every major API area.
 * Requires MongoDB + the API server to be running.
 *
 * Usage: npm run smoke
 */
const BASE = process.env.API_URL || 'http://localhost:5000/api';
let adminToken = '';
let customerToken = '';
let passed = 0;
const created = { product: null, order: null, message: null, review: null, report: null };

async function request(path, { method = 'GET', body, token } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.success === false) {
    const detail = json.details ? JSON.stringify(json.details) : '';
    throw new Error(`${method} ${path} → ${res.status}: ${json.message || 'failed'} ${detail}`);
  }
  return json;
}

async function step(label, fn) {
  try {
    await fn();
    passed += 1;
    console.log(`  ✅ ${label}`);
  } catch (error) {
    console.error(`  ❌ ${label}`);
    console.error(`     ${error.message}`);
    throw error;
  }
}

async function main() {
  console.log('');
  console.log('  HOTSHOT CAFFEINE — API SMOKE TEST');
  console.log('  --------------------------------');
  console.log(`  ${BASE}`);
  console.log('');

  await step('Health check', async () => {
    const res = await request('/health');
    if (res.data.status !== 'ok') throw new Error('Health status is not ok');
  });

  await step('Admin login (PIN 1234)', async () => {
    const res = await request('/auth/admin/login', {
      method: 'POST',
      body: { pin: process.env.ADMIN_PIN || '1234' },
    });
    adminToken = res.data.token;
    if (!adminToken) throw new Error('No admin token returned');
  });

  await step('Admin profile', async () => {
    await request('/auth/admin/me', { token: adminToken });
  });

  await step('Public settings', async () => {
    const res = await request('/settings');
    if (!res.data.settings.storeName) throw new Error('Missing store settings');
  });

  await step('Categories list', async () => {
    const res = await request('/categories?withCounts=true');
    if (res.data.categories.length < 7) throw new Error('Seed categories missing');
  });

  await step('Products list + search + featured', async () => {
    const all = await request('/products?limit=500');
    if (all.data.products.length < 56) throw new Error('Seed products missing');

    await request('/products?q=mocha&limit=5');
    const featured = await request('/products?featured=true');
    if (featured.data.products.length === 0) throw new Error('No featured products');
  });

  await step('Product get by id', async () => {
    const res = await request('/products/hc-1');
    if (res.data.product.name !== 'Signature Espresso') throw new Error('Wrong product');
  });

  await step('Admin product create / update / delete', async () => {
    const create = await request('/products', {
      method: 'POST',
      token: adminToken,
      body: {
        name: 'Smoke Test Latte',
        category: 'hot-coffee',
        price: 500,
        desc: 'Created by smoke test',
        image: '/fallback.svg',
        rating: 4.5,
        reviews: 0,
        kcal: 100,
        badge: 'Test',
        featured: false,
      },
    });
    created.product = create.data.product.id;

    const update = await request(`/products/${created.product}`, {
      method: 'PUT',
      token: adminToken,
      body: {
        name: 'Smoke Test Latte Updated',
        category: 'hot-coffee',
        price: 550,
      },
    });
    if (update.data.product.price !== 550) throw new Error('Update did not apply');
  });

  await step('Promo validation (HOTSHOT10)', async () => {
    const res = await request('/promos/validate', {
      method: 'POST',
      body: { code: 'HOTSHOT10', subtotal: 1000 },
    });
    if (res.data.discount !== 100) throw new Error(`Expected Rs 100 discount, got ${res.data.discount}`);
  });

  await step('Customer login', async () => {
    const res = await request('/auth/customer/login', {
      method: 'POST',
      body: { phone: '+92 300 9998887', name: 'Smoke Tester' },
    });
    customerToken = res.data.token;
    if (!customerToken) throw new Error('No customer token returned');
  });

  await step('Place order (server-calculated totals)', async () => {
    const res = await request('/orders', {
      method: 'POST',
      body: {
        items: [
          {
            id: 'hc-1',
            name: 'Signature Espresso',
            category: 'hot-coffee',
            image: '/fallback.svg',
            size: 'Regular',
            price: 450,
            qty: 2,
          },
        ],
        customer: {
          name: 'Smoke Tester',
          email: 'smoke@example.com',
          phone: '+92 300 9998887',
          address: 'House 1, Gulberg III',
          city: 'Lahore',
          notes: 'Smoke test order',
          deliveryType: 'delivery',
          payment: 'Cash on delivery',
        },
        promo: 'HOTSHOT10',
        source: 'smoke-test',
      },
    });

    created.order = res.data.order.id;
    const totals = res.data.order.totals;
    if (totals.subtotal !== 900) throw new Error(`Expected subtotal 900, got ${totals.subtotal}`);
    if (totals.discount !== 90) throw new Error(`Expected discount 90, got ${totals.discount}`);
    if (totals.total !== 1000) throw new Error(`Expected total 1000, got ${totals.total}`);
  });

  await step('My orders (customer)', async () => {
    const res = await request('/orders/my', { token: customerToken });
    if (!res.data.orders.some((order) => order.id === created.order)) {
      throw new Error('New order not found in customer history');
    }
  });

  await step('Admin order list + status update', async () => {
    const res = await request('/orders?status=pending', { token: adminToken });
    if (!res.data.orders.some((order) => order.id === created.order)) {
      throw new Error('Order missing from admin list');
    }

    const updated = await request(`/orders/${created.order}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: { status: 'preparing', note: 'Smoke test' },
    });
    if (updated.data.order.status !== 'preparing') throw new Error('Status not updated');
  });

  await step('Contact message + admin inbox', async () => {
    const create = await request('/messages', {
      method: 'POST',
      body: {
        name: 'Smoke Tester',
        email: 'smoke@example.com',
        phone: '+92 300 9998887',
        subject: 'Smoke test',
        message: 'This message was created by the smoke test.',
      },
    });
    created.message = create.data.message.id;

    const list = await request('/messages', { token: adminToken });
    if (!list.data.messages.some((message) => message.id === created.message)) {
      throw new Error('Message missing from admin inbox');
    }

    const status = await request(`/messages/${created.message}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: { status: 'read' },
    });
    if (status.data.message.status !== 'read') throw new Error('Message status not updated');
  });

  await step('Review create + hide + delete', async () => {
    const create = await request('/reviews', {
      method: 'POST',
      body: {
        name: 'Smoke Tester',
        role: 'Tester',
        text: 'Automated smoke test review.',
        rating: 5,
      },
    });
    created.review = create.data.review.id;

    const hide = await request(`/reviews/${created.review}/approval`, {
      method: 'PATCH',
      token: adminToken,
      body: { approved: false },
    });
    if (hide.data.review.approved !== false) throw new Error('Review hide failed');
  });

  await step('Daily report + close store + reopen', async () => {
    const live = await request('/reports/daily', { token: adminToken });
    if (live.data.report.totalOrders < 1) throw new Error('Daily stats should include smoke order');

    const closed = await request('/reports/close-store', {
      method: 'POST',
      token: adminToken,
      body: { note: 'Smoke test report' },
    });
    created.report = closed.data.report.id;
    if (closed.data.settings.storeOpen !== false) throw new Error('Store did not close');

    const reopened = await request('/reports/open-store', {
      method: 'POST',
      token: adminToken,
    });
    if (reopened.data.settings.storeOpen !== true) throw new Error('Store did not reopen');

    const list = await request('/reports', { token: adminToken });
    if (!list.data.reports.some((report) => report.id === created.report)) {
      throw new Error('Saved report missing');
    }
  });

  await step('Dashboard stats', async () => {
    const res = await request('/dashboard/stats', { token: adminToken });
    if (typeof res.data.today.sales !== 'number') throw new Error('Dashboard sales missing');
    if (res.data.counts.products < 56) throw new Error('Dashboard product count wrong');
  });

  await step('Hero slides', async () => {
    const res = await request('/hero-slides');
    if (res.data.slides.length < 5) throw new Error('Hero slides missing');
  });

  await step('Cleanup test data', async () => {
    if (created.product) await request(`/products/${created.product}`, { method: 'DELETE', token: adminToken });
    if (created.order) await request(`/orders/${created.order}`, { method: 'DELETE', token: adminToken });
    if (created.message) await request(`/messages/${created.message}`, { method: 'DELETE', token: adminToken });
    if (created.review) await request(`/reviews/${created.review}`, { method: 'DELETE', token: adminToken });
    if (created.report) await request(`/reports/${created.report}`, { method: 'DELETE', token: adminToken });
  });

  console.log('');
  console.log(`  🎉 SMOKE TEST PASSED — ${passed} checks`);
  console.log('');
}

main().catch((error) => {
  console.error('');
  console.error('  ❌ SMOKE TEST FAILED');
  console.error('  ', error.message);
  console.error('');
  process.exit(1);
});
