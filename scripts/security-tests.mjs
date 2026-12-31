import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

// Loads a Base44 function entry point (plain JS syntax in a .ts file) without
// needing the Deno-only `npm:` import, injecting a mocked SDK factory.
const loadHandler = (relativePath, createClientFromRequest) => {
  const source = fs
    .readFileSync(path.resolve(process.cwd(), relativePath), 'utf8')
    .replace(/^import .*?;\s*$/gm, '')
    .replace('export default async function (req)', 'return async function (req)');
  return new Function('createClientFromRequest', source)(createClientFromRequest);
};

const request = (body) => ({ json: async () => body });
const json = async (response) => ({ status: response.status, data: await response.json() });

const SAMPLE_DELIVERY = {
  id: 'delivery-1',
  code: 'TCK-4821',
  tracking_token: 'secret-tracking-token',
  delivery_code: '1234',
  merchant_key: 'merchant-user-1',
  merchant_user_id: 'merchant-user-1',
  courier_user_id: 'courier-user-1',
  client_phone: '+22890000001',
  merchant_phone: '+22890000002',
  pickup_address: 'Private pickup address',
  dropoff_address: 'Public dropoff',
  status: 'en_route',
  payment_status: 'sequestre',
  fee: 1500,
  courier_name: 'Awa',
  courier_phone: '+22890000003',
  courier_lat: 6.13,
  courier_lng: 1.22,
  created_date: new Date().toISOString(),
};

const FORBIDDEN_PUBLIC_FIELDS = [
  'merchant_key',
  'tracking_token',
  'merchant_user_id',
  'courier_user_id',
  'client_phone',
  'merchant_phone',
  'pickup_address',
];

// ---------------------------------------------------------------------------
// deliveryStatus
// ---------------------------------------------------------------------------
const makeStatusClient = ({ user = null, delivery = SAMPLE_DELIVERY } = {}) => {
  const calls = [];
  const entities = {
    Delivery: {
      get: async (id) => {
        calls.push(['get', id]);
        if (!delivery || delivery.id !== id) throw { status: 404 };
        return delivery;
      },
      filter: async (query, options) => {
        calls.push(['filter', query, options]);
        const items = delivery && (query.tracking_token === delivery.tracking_token ||
          query.code === delivery.code ||
          (query.id?.$in || []).includes(delivery.id))
          ? [delivery]
          : [];
        return { items };
      },
    },
  };
  return {
    calls,
    client: {
      auth: {
        me: async () => {
          if (!user) throw { status: 401 };
          return user;
        },
      },
      entities,
    },
  };
};

test('deliveryStatus: internal id lookup requires authentication (401)', async () => {
  const { client } = makeStatusClient({ user: null });
  const handler = loadHandler('base44/functions/deliveryStatus/entry.ts', () => client);
  const res = await json(await handler(request({ action: 'watch', id: 'delivery-1' })));
  assert.equal(res.status, 401);
});

test('deliveryStatus: internal id lookup blocks non-owner (403 IDOR)', async () => {
  const { client } = makeStatusClient({ user: { id: 'stranger', role: 'client' } });
  const handler = loadHandler('base44/functions/deliveryStatus/entry.ts', () => client);
  const res = await json(await handler(request({ action: 'watch', id: 'delivery-1' })));
  assert.equal(res.status, 403);
});

test('deliveryStatus: internal id lookup allows owner and returns minimal brief', async () => {
  const { client } = makeStatusClient({ user: { id: 'merchant-user-1', role: 'merchant' } });
  const handler = loadHandler('base44/functions/deliveryStatus/entry.ts', () => client);
  const res = await json(await handler(request({ action: 'watch', id: 'delivery-1' })));
  assert.equal(res.status, 200);
  assert.equal(res.data.delivery.id, 'delivery-1');
  for (const field of FORBIDDEN_PUBLIC_FIELDS) assert.equal(field in res.data.delivery, false, field);
});

test('deliveryStatus: public token tracking works without login and returns minimal brief', async () => {
  const { client } = makeStatusClient({ user: null });
  const handler = loadHandler('base44/functions/deliveryStatus/entry.ts', () => client);
  const res = await json(await handler(request({ action: 'watch', token: 'secret-tracking-token' })));
  assert.equal(res.status, 200);
  assert.equal(res.data.delivery.status, 'en_route');
  assert.equal(res.data.delivery.restricted, undefined);
  for (const field of FORBIDDEN_PUBLIC_FIELDS) assert.equal(field in res.data.delivery, false, field);
});

test('deliveryStatus: code-only lookup is status-only (no courier phone/coordinates)', async () => {
  const { client } = makeStatusClient({ user: null });
  const handler = loadHandler('base44/functions/deliveryStatus/entry.ts', () => client);
  const res = await json(await handler(request({ action: 'watch', code: 'TCK-4821' })));
  assert.equal(res.status, 200);
  assert.equal(res.data.delivery.restricted, true);
  assert.equal('courier_phone' in res.data.delivery, false);
  assert.equal('courier_lat' in res.data.delivery, false);
  assert.equal(res.data.delivery.status, 'en_route');
});

test('deliveryStatus: "many" requires auth and filters out deliveries the user does not own', async () => {
  const { client } = makeStatusClient({ user: { id: 'stranger', role: 'client' } });
  const handler = loadHandler('base44/functions/deliveryStatus/entry.ts', () => client);
  const unauth = await json(await loadHandler('base44/functions/deliveryStatus/entry.ts', () => makeStatusClient().client)(
    request({ action: 'many', ids: ['delivery-1'] })
  ));
  assert.equal(unauth.status, 401);
  const res = await json(await handler(request({ action: 'many', ids: ['delivery-1'] })));
  assert.equal(res.status, 200);
  assert.deepEqual(res.data.versions, {});
  assert.equal(res.data.changed, true);
});

test('deliveryStatus: rejects non-object bodies and hides internal errors', async () => {
  const handler = loadHandler('base44/functions/deliveryStatus/entry.ts', () => ({
    auth: { me: async () => ({ id: 'merchant-user-1' }) },
    entities: { Delivery: { get: async () => { throw new Error('DB_PASSWORD=leak'); } } },
  }));
  const bad = await json(await handler(request(['invalid'])));
  assert.equal(bad.status, 400);
  const err = await json(await handler(request({ action: 'watch', id: 'delivery-1' })));
  assert.equal(err.status, 500);
  assert.equal(err.data.error.includes('leak'), false);
  assert.equal(err.data.error, 'Une erreur interne est survenue.');
});

// ---------------------------------------------------------------------------
// trackard
// ---------------------------------------------------------------------------
const makeTrackardClient = ({
  user = null,
  delivery = SAMPLE_DELIVERY,
  deliveriesByMerchant = [SAMPLE_DELIVERY],
  couriers = [{ id: 'courier-1', full_name: 'Awa', phone: '+22890000003', status: 'verifie' }],
} = {}) => {
  const created = [];
  const entities = {
    Delivery: {
      create: async (record) => {
        const item = { id: 'new-delivery', created_date: new Date().toISOString(), ...record };
        created.push(item);
        return item;
      },
      filter: async (query, options) => {
        if (query.merchant_user_id) return { items: deliveriesByMerchant };
        if (query.tracking_token && delivery?.tracking_token === query.tracking_token) return { items: [delivery] };
        if (query.code && delivery?.code === query.code) return { items: [delivery] };
        return { items: [] };
      },
      update: async () => ({}),
    },
    DeliveryEvent: { create: async () => ({}), filter: async () => ({ items: [{ type: 'creation', actor: 'Commerçant' }] }) },
    Dispute: { filter: async () => ({ items: [{ id: 'd1', status: 'ouvert', reason: 'Retard', details: 'x', created_date: '2026-01-01', internal_note: 'secret' }] }) },
    Courier: {
      filter: async (query) => ({
        items: query?.user_id ? couriers.filter((c) => c.user_id === query.user_id) : couriers,
      }),
    },
  };
  return {
    created,
    client: {
      auth: {
        me: async () => {
          if (!user) throw { status: 401 };
          return user;
        },
      },
      asServiceRole: {
        entities,
        integrations: { Core: { CreateFileSignedUrl: async () => ({ signed_url: 'https://example.invalid/signed' }) } },
      },
    },
  };
};

test('trackard: token-based track returns allow-listed fields only (no secrets/PII)', async () => {
  const { client } = makeTrackardClient();
  const handler = loadHandler('base44/functions/trackard/entry.ts', () => client);
  const res = await json(await handler(request({ action: 'track', token: 'secret-tracking-token' })));
  assert.equal(res.status, 200);
  assert.equal(res.data.delivery.code, 'TCK-4821');
  assert.equal(res.data.delivery.delivery_code, '1234');
  for (const field of FORBIDDEN_PUBLIC_FIELDS) assert.equal(field in res.data.delivery, false, field);
  assert.equal('actor' in res.data.events[0], false);
  assert.equal('internal_note' in res.data.disputes[0], false);
});

test('trackard: code-only track is status-only (no handover code, phone, address, or proofs)', async () => {
  const { client } = makeTrackardClient();
  const handler = loadHandler('base44/functions/trackard/entry.ts', () => client);
  const res = await json(await handler(request({ action: 'track', token: 'TCK-4821' })));
  assert.equal(res.status, 200);
  assert.equal(res.data.delivery.restricted, true);
  assert.equal(res.data.delivery.status, 'en_route');
  for (const field of [...FORBIDDEN_PUBLIC_FIELDS, 'delivery_code', 'courier_phone', 'courier_lat', 'dropoff_address', 'items_summary']) {
    assert.equal(field in res.data.delivery, false, field);
  }
  assert.deepEqual(res.data.proofs, {});
  assert.equal('detail' in res.data.events[0], false);
});

test('trackard: courier_roster and merchant_couriers never expose phone numbers', async () => {
  const { client } = makeTrackardClient({ user: { id: 'merchant-user-1', role: 'merchant' } });
  const handler = loadHandler('base44/functions/trackard/entry.ts', () => client);
  for (const action of ['courier_roster', 'merchant_couriers']) {
    const res = await json(await handler(request({ action })));
    assert.equal(res.status, 200);
    assert.ok(res.data.couriers.length > 0);
    for (const courier of res.data.couriers) assert.equal('phone' in courier, false, action);
  }
});

test('trackard: merchant_create enforces server-side fee bounds and deduplicates retries', async () => {
  const { client, created } = makeTrackardClient({
    user: { id: 'merchant-user-1', role: 'merchant' },
    deliveriesByMerchant: [],
  });
  const originalFilter = client.asServiceRole.entities.Delivery.filter;
  client.asServiceRole.entities.Delivery.filter = async (query, options) => {
    if (query.merchant_user_id && created.length) return { items: created };
    return originalFilter(query, options);
  };
  const handler = loadHandler('base44/functions/trackard/entry.ts', () => client);
  const base = {
    action: 'merchant_create',
    client_name: 'Client',
    client_phone: '+22890000001',
    dropoff_address: 'Public dropoff',
    dropoff_landmark: 'Carrefour',
    items: [{ name: 'Produit', price: 1000, qty: 1 }],
  };
  const tooLow = await json(await handler(request({ ...base, fee: -100 })));
  assert.equal(tooLow.status, 400);
  const tooHigh = await json(await handler(request({ ...base, fee: 9999999 })));
  assert.equal(tooHigh.status, 400);
  const ok = await json(await handler(request({ ...base, fee: 1500 })));
  assert.equal(ok.status, 200);
  assert.equal(created.length, 1);
  const dup = await json(await handler(request({ ...base, fee: 1500 })));
  assert.equal(dup.status, 200);
  assert.equal(dup.data.deduped, true);
  assert.equal(created.length, 1);
});

test('trackard: admin actions require admin role; invalid ids and array bodies are rejected', async () => {
  const { client } = makeTrackardClient({ user: { id: 'merchant-user-1', role: 'merchant' } });
  const handler = loadHandler('base44/functions/trackard/entry.ts', () => client);
  assert.equal((await json(await handler(request({ action: 'admin_stats' })))).status, 403);
  assert.equal((await json(await handler(request({ action: 'merchant_cancel', delivery_id: '../etc/passwd' })))).status, 400);
  assert.equal((await json(await handler(request(['invalid'])))).status, 400);
});

test('trackard: authenticated work_history strips secrets/handover codes', async () => {
  const { client } = makeTrackardClient({ user: { id: 'merchant-user-1', role: 'merchant' } });
  const handler = loadHandler('base44/functions/trackard/entry.ts', () => client);
  const res = await json(await handler(request({ action: 'work_history' })));
  assert.equal(res.status, 200);
  assert.equal(res.data.items.length, 1);
  assert.equal('merchant_key' in res.data.items[0], false);
  assert.equal('tracking_token' in res.data.items[0], false);
  assert.equal('delivery_code' in res.data.items[0], false);
});

test('trackard: internal errors return generic message only', async () => {
  const handler = loadHandler('base44/functions/trackard/entry.ts', () => ({
    auth: { me: async () => ({ id: 'merchant-user-1', role: 'merchant' }) },
    asServiceRole: { entities: { Delivery: { filter: async () => { throw new Error('SECRET_STACK_DETAIL'); } } } },
  }));
  const res = await json(await handler(request({ action: 'merchant_create' })));
  assert.equal(res.status, 500);
  assert.equal(res.data.error, 'Une erreur interne est survenue.');
});
