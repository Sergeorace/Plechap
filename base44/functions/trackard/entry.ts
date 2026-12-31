import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const MAX_TEXT = 400;

const clean = (value, max = MAX_TEXT) =>
  typeof value === 'string' ? value.trim().slice(0, max) : '';

const randomDigits = (len) => {
  let out = '';
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  for (let i = 0; i < len; i += 1) out += String(bytes[i] % 10);
  return out;
};

const fail = (status, message) => Response.json({ error: message }, { status });

const badId = (value) => Boolean(value) && !/^[a-zA-Z0-9_-]{1,80}$/.test(String(value));

const safeError = (error) => {
  const status = Number(error?.status || error?.statusCode || 500);
  if (status === 401) return fail(401, 'Connectez-vous pour continuer.');
  if (status === 403) return fail(403, 'Accès refusé.');
  if (status === 404) return fail(404, 'Ressource introuvable.');
  if (status === 429) return fail(429, 'Trop de demandes. Réessayez dans un instant.');
  // Never leak internal error messages or stack traces to callers.
  console.error('[trackard] internal error', { name: error?.name, status });
  return fail(500, 'Une erreur interne est survenue.');
};

const ORDER_DELIVERY_FEE = 1500;

// Référence de course unique, ex: TCK-4821
const uniqueDeliveryCode = async (db) => {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const candidate = `TCK-${randomDigits(4)}`;
    const existing = await db.entities.Delivery.filter({ code: candidate }, { limit: 1 });
    if (!(existing.items || []).length) return candidate;
  }
  return `TCK-${Date.now().toString().slice(-4)}`;
};

const currentUser = async (client) => {
  try {
    return await client.auth.me();
  } catch {
    return null;
  }
};

const getCourier = (db, courierId) =>
  db.entities.Courier.get(courierId).catch((e) => (e.status === 404 ? null : Promise.reject(e)));

// Un compte livreur ne peut agir que sur ses propres courses.
const resolveCourier = async (db, userId, courierId) => {
  if (!userId) return null;
  if (courierId) {
    const courier = await getCourier(db, courierId);
    if (courier) return courier.user_id === userId ? courier : null;
  }
  const page = await db.entities.Courier.filter({ user_id: userId }, { limit: 1 });
  return (page.items || [])[0] || null;
};

const logEvent = (db, delivery, type, title, detail, actor) =>
  db.entities.DeliveryEvent.create({
    delivery_id: delivery.id,
    delivery_code: delivery.code,
    type,
    title,
    detail: detail || '',
    actor: actor || '',
  });

// Authenticated merchant/courier views: remove secrets and one-time handover codes.
const stripSecrets = (delivery) => {
  const { merchant_key, tracking_token, delivery_code, ...rest } = delivery;
  return rest;
};

// Allow-list of fields safe to return on public tracking pages.
const publicDelivery = (delivery) => ({
  id: delivery.id,
  code: delivery.code || '',
  status: delivery.status || 'en_attente',
  payment_status: delivery.payment_status || 'en_attente',
  payment_method: delivery.payment_method || 'cash',
  fee: Number(delivery.fee || 0),
  dispute_open: Boolean(delivery.dispute_open),
  courier_name: delivery.courier_name || '',
  courier_phone: delivery.courier_phone || '',
  courier_lat: typeof delivery.courier_lat === 'number' ? delivery.courier_lat : null,
  courier_lng: typeof delivery.courier_lng === 'number' ? delivery.courier_lng : null,
  last_location_at: delivery.last_location_at || '',
  accepted_at: delivery.accepted_at || '',
  picked_at: delivery.picked_at || '',
  delivered_at: delivery.delivered_at || '',
  dropoff_address: delivery.dropoff_address || '',
  dropoff_landmark: delivery.dropoff_landmark || '',
  dropoff_notes: delivery.dropoff_notes || '',
  package_desc: delivery.package_desc || '',
  package_size: delivery.package_size || '',
  items_summary: delivery.items_summary || '',
  delivery_code: delivery.delivery_code || '',
});

// Code-only lookup (TCK-XXXX is short and guessable): expose status only.
// Full tracking details require the unguessable tracking_token link.
const minimalDelivery = (delivery) => ({
  id: delivery.id,
  code: delivery.code || '',
  status: delivery.status || 'en_attente',
  payment_status: delivery.payment_status || 'en_attente',
  courier_name: delivery.courier_name || '',
  accepted_at: delivery.accepted_at || '',
  picked_at: delivery.picked_at || '',
  delivered_at: delivery.delivered_at || '',
  restricted: true,
});

async function signProofs(db, deliveries) {
  const targets = deliveries.filter((d) => d.pickup_proof_uri || d.delivery_proof_uri).slice(0, 12);
  const proofs = {};
  await Promise.allSettled(
    targets.map(async (d) => {
      const entry = {};
      if (d.pickup_proof_uri) {
        const res = await db.integrations.Core.CreateFileSignedUrl({ file_uri: d.pickup_proof_uri, expires_in: 3600 });
        entry.pickup_url = res?.signed_url;
      }
      if (d.delivery_proof_uri) {
        const res = await db.integrations.Core.CreateFileSignedUrl({ file_uri: d.delivery_proof_uri, expires_in: 3600 });
        entry.delivery_url = res?.signed_url;
      }
      proofs[d.id] = entry;
    })
  );
  return proofs;
}

async function eventsFor(db, deliveryIds) {
  if (!deliveryIds.length) return [];
  const page = await db.entities.DeliveryEvent.filter(
    { delivery_id: { $in: deliveryIds } },
    { sort: '-created_date', limit: 200 }
  );
  return page.items || [];
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const db = base44.asServiceRole;
    const body = await req.json().catch(() => ({}));
    if (!body || typeof body !== 'object' || Array.isArray(body)) return fail(400, 'Requête invalide.');
    const action = clean(body.action, 60);
    for (const field of ['delivery_id', 'courier_id', 'user_id', 'merchant_id', 'product_id', 'dispute_id']) {
      if (badId(body[field])) return fail(400, 'Identifiant invalide.');
    }

    const courierActions = action.startsWith('courier_');
    const adminActions = action.startsWith('admin_');
    const accountScoped =
      action.startsWith('merchant_') ||
      action === 'work_history' ||
      (courierActions && !['courier_register', 'courier_me', 'courier_roster'].includes(action));
    const user = accountScoped || adminActions ? await currentUser(base44) : null;
    if ((accountScoped || adminActions) && !user) return fail(401, 'Connectez-vous pour continuer.');
    // La console d'administration est strictement réservée aux comptes administrateurs.
    if (adminActions && user.role !== 'admin') return fail(403, 'Accès réservé à l’administration Trackard.');

    if (courierActions && !['courier_register', 'courier_me', 'courier_roster'].includes(action)) {
      const courierAccount = await resolveCourier(db, user.id, clean(body.courier_id, 80));
      if (!courierAccount) return fail(403, 'Compte livreur non reconnu.');
      body.courier_id = courierAccount.id;
    }

    if (action === 'merchant_create') {
      // Basic server-side idempotency guard against duplicate submissions (double-click / retries).
      const recent = await db.entities.Delivery.filter(
        { merchant_user_id: user.id },
        { sort: '-created_date', limit: 10 }
      );
      const recentDup = (recent.items || []).find((d) => {
        const sameClient = (d.client_phone || '') === clean(body.client_phone, 40);
        const sameDrop = (d.dropoff_address || '') === clean(body.dropoff_address);
        const age = d.created_date ? Date.now() - new Date(d.created_date).getTime() : Infinity;
        return sameClient && sameDrop && age < 2 * 60 * 1000 && ['en_attente', 'acceptee', 'retiree', 'en_route'].includes(d.status);
      });
      if (recentDup) return Response.json({ delivery: recentDup, deduped: true });

      const items = (Array.isArray(body.items) ? body.items : [])
        .slice(0, 20)
        .map((raw) => ({
          product_id: clean(raw?.product_id, 80),
          name: clean(raw?.name, 120),
          price: Math.max(0, Number(raw?.price) || 0),
          qty: Math.min(99, Math.max(1, Number(raw?.qty) || 1)),
        }))
        .filter((item) => item.name);
      const items_summary = items.map((item) => `${item.qty}× ${item.name}`).join(' · ').slice(0, 300);
      const items_total = items.reduce((sum, item) => sum + item.price * item.qty, 0);

      const payload = {
        merchant_key: user.id,
        merchant_user_id: user.id,
        merchant_name: clean(body.merchant_name, 120) || clean(user.shop_name, 120) || clean(user.display_name, 120) || 'Commerçant',
        merchant_phone: clean(body.merchant_phone, 40) || clean(user.phone, 40),
        items,
        items_summary,
        items_total,
        client_name: clean(body.client_name, 120),
        client_phone: clean(body.client_phone, 40),
        pickup_address: clean(body.pickup_address),
        pickup_landmark: clean(body.pickup_landmark),
        zone: clean(body.zone, 60) || clean(body.dropoff_address, 60),
        dropoff_address: clean(body.dropoff_address),
        dropoff_landmark: clean(body.dropoff_landmark),
        dropoff_notes: clean(body.dropoff_notes, 300),
        package_desc: clean(body.package_desc, 200) || items_summary,
        package_size: ['petit', 'moyen', 'volumineux'].includes(body.package_size) ? body.package_size : 'moyen',
        payment_method: body.payment_method === 'cash' ? 'cash' : 'mobile_money',
        time_slot: clean(body.time_slot, 60),
      };
      const fee = Math.round(Number(body.fee));

      if (!items.length) return fail(400, 'Choisissez au moins un produit à livrer.');
      if (!payload.client_name || !payload.client_phone) return fail(400, 'Nom et téléphone du client requis.');
      if (!payload.dropoff_address || !payload.dropoff_landmark) return fail(400, 'Adresse et point de repère requis.');
      // Server-side amount guardrail: never trust an arbitrary client-supplied fee.
      if (!Number.isFinite(fee) || fee < 500 || fee > 50000) return fail(400, 'Frais de livraison invalides.');

      const code = await uniqueDeliveryCode(db);

      const delivery = await db.entities.Delivery.create({
        ...payload,
        code,
        tracking_token: crypto.randomUUID(),
        delivery_code: randomDigits(4),
        fee,
        payment_status: payload.payment_method === 'mobile_money' ? 'sequestre' : 'en_attente',
        status: 'en_attente',
        dispute_open: false,
      });

      await logEvent(db, delivery, 'creation', 'Course créée', `${payload.merchant_name} a créé la course.`, 'Commerçant');

      return Response.json({ delivery });
    }

    if (action === 'merchant_feed') {
      const [page, couriersPage] = await Promise.all([
        db.entities.Delivery.filter({ merchant_user_id: user.id }, { sort: '-created_date', limit: 60 }),
        db.entities.Courier.filter({}, { limit: 200 }),
      ]);
      const accountCourierIds = new Set(
        (couriersPage.items || []).filter((courier) => courier.user_id).map((courier) => courier.id)
      );
      const deliveries = (page.items || []).map((delivery) => ({
        ...delivery,
        courier_has_account: delivery.courier_id ? accountCourierIds.has(delivery.courier_id) : false,
      }));
      const events = await eventsFor(db, deliveries.map((d) => d.id));
      const proofs = await signProofs(db, deliveries);

      const active = deliveries.filter((d) => ['en_attente', 'acceptee', 'retiree', 'en_route'].includes(d.status));
      const done = deliveries.filter((d) => d.status === 'livree');

      // Activité des 7 derniers jours pour le graphique du tableau de bord.
      const today = new Date();
      const days = Array.from({ length: 7 }, (_, index) => {
        const date = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - (6 - index)));
        return date.toISOString().slice(0, 10);
      });
      const series = days.map((day) => {
        const createdToday = deliveries.filter((d) => (d.created_date || '').slice(0, 10) === day);
        const deliveredToday = deliveries.filter((d) => (d.delivered_at || '').slice(0, 10) === day);
        return {
          day,
          orders: createdToday.length,
          delivered: deliveredToday.length,
          amount: deliveredToday.reduce((sum, d) => sum + Number(d.fee || 0), 0),
        };
      });

      const stats = {
        active: active.length,
        done: done.length,
        escrow: deliveries
          .filter((d) => d.payment_status === 'sequestre')
          .reduce((sum, d) => sum + Number(d.fee || 0), 0),
        paid_out: done.reduce((sum, d) => sum + Number(d.fee || 0), 0),
        series,
      };

      return Response.json({ deliveries, events, proofs, stats });
    }

    if (action === 'merchant_cancel') {
      const delivery = await db.entities.Delivery.get(body.delivery_id || '').catch((e) =>
        e.status === 404 ? null : Promise.reject(e)
      );
      if (!delivery || delivery.merchant_user_id !== user.id) return fail(404, 'Course introuvable.');
      if (['livree', 'annulee'].includes(delivery.status)) return fail(400, 'Cette course ne peut plus être annulée.');

      const updated = await db.entities.Delivery.update(delivery.id, {
        status: 'annulee',
        payment_status: delivery.payment_status === 'sequestre' ? 'rembourse' : delivery.payment_status,
      });
      await logEvent(db, delivery, 'annulation', 'Course annulée', 'Le commerçant a annulé la course.', 'Commerçant');
      return Response.json({ delivery: updated });
    }

    if (action === 'merchant_couriers') {
      // Merchant's courier picker only needs display/selection fields, not phone numbers.
      const page = await db.entities.Courier.filter({ status: 'verifie' }, { sort: '-created_date', limit: 60 });
      const norm = (value) =>
        String(value || '')
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9]+/g, ' ')
          .trim();
      const zone = norm(clean(body.zone, 60));
      const couriers = (page.items || [])
        .map((courier) => {
          const courierZone = norm(courier.zone);
          return {
            id: courier.id,
            full_name: courier.full_name,
            zone: courier.zone || '',
            vehicle: courier.vehicle || '',
            rating: Number(courier.rating || 0),
            deliveries_count: Number(courier.deliveries_count || 0),
            has_account: Boolean(courier.user_id),
            same_zone:
              Boolean(zone) && Boolean(courierZone) && (courierZone.includes(zone) || zone.includes(courierZone)),
          };
        })
        .sort((a, b) => Number(b.same_zone) - Number(a.same_zone) || b.rating - a.rating);
      return Response.json({ couriers });
    }

    if (action === 'merchant_add_courier') {
      const full_name = clean(body.full_name, 120);
      const phone = clean(body.phone, 40);
      if (!full_name || !phone) return fail(400, 'Nom et téléphone du livreur requis.');

      const courier = await db.entities.Courier.create({
        full_name,
        phone,
        zone: clean(body.zone, 80),
        vehicle: clean(body.vehicle, 80),
        status: 'verifie',
        verified_at: new Date().toISOString(),
        rating: 0,
        deliveries_count: 0,
      });
      return Response.json({ courier });
    }

    if (action === 'merchant_deliver') {
      const delivery = await db.entities.Delivery.get(body.delivery_id || '').catch((e) =>
        e.status === 404 ? null : Promise.reject(e)
      );
      if (!delivery || delivery.merchant_user_id !== user.id) return fail(404, 'Course introuvable.');
      if (!delivery.courier_id) return fail(400, 'Choisissez d’abord un livreur.');
      if (delivery.status === 'livree') return fail(400, 'Cette course est déjà livrée.');

      const courier = await db.entities.Courier.get(delivery.courier_id).catch(() => null);
      if (courier?.user_id) return fail(400, 'Ce livreur valide lui-même la remise depuis son espace.');
      if (!['acceptee', 'retiree', 'en_route'].includes(delivery.status)) {
        return fail(400, 'Le livreur doit d’abord récupérer le colis.');
      }

      const code = clean(body.code, 10).replace(/\D/g, '');
      if (!code || code !== delivery.delivery_code) return fail(400, 'Code de remise incorrect. Demandez-le au client.');

      const now = new Date().toISOString();
      const updated = await db.entities.Delivery.update(delivery.id, {
        status: 'livree',
        picked_at: delivery.picked_at || now,
        delivered_at: now,
        payment_status: 'libere',
      });
      if (courier) {
        await db.entities.Courier.update(courier.id, {
          deliveries_count: Number(courier.deliveries_count || 0) + 1,
        });
      }
      await logEvent(db, delivery, 'remise', 'Colis remis', 'Code de remise validé par le commerçant, paiement libéré.', 'Commerçant');
      return Response.json({ delivery: updated });
    }

    if (action === 'merchant_assign_courier') {
      const delivery = await db.entities.Delivery.get(body.delivery_id || '').catch((e) =>
        e.status === 404 ? null : Promise.reject(e)
      );
      if (!delivery || delivery.merchant_user_id !== user.id) return fail(404, 'Course introuvable.');
      if (delivery.status !== 'en_attente') return fail(400, 'Cette course a déjà un livreur.');

      const courier = await db.entities.Courier.get(body.courier_id || '').catch((e) =>
        e.status === 404 ? null : Promise.reject(e)
      );
      if (!courier) return fail(404, 'Livreur introuvable.');
      if (courier.status === 'suspendu') return fail(400, 'Ce livreur est suspendu.');

      const updated = await db.entities.Delivery.update(delivery.id, {
        status: 'acceptee',
        courier_id: courier.id,
        courier_user_id: courier.user_id || '',
        courier_name: courier.full_name,
        courier_phone: courier.phone || '',
        accepted_at: new Date().toISOString(),
      });
      await logEvent(
        db,
        delivery,
        'acceptation',
        'Livreur assigné',
        `${courier.full_name} a été choisi par le commerçant.`,
        'Commerçant'
      );
      return Response.json({ delivery: updated });
    }

    // Commande passée par un client directement sur la boutique publique.
    if (action === 'order_place') {
      const merchantId = clean(body.merchant_id, 80);
      const productId = clean(body.product_id, 80);
      if (!merchantId || !productId) return fail(400, 'Produit introuvable.');

      const merchant = await db.entities.User.get(merchantId).catch((e) =>
        e.status === 404 ? null : Promise.reject(e)
      );
      if (!merchant) return fail(404, 'Boutique introuvable.');

      const product = await db.entities.Product.get(productId).catch((e) =>
        e.status === 404 ? null : Promise.reject(e)
      );
      if (!product || product.merchant_user_id !== merchantId) return fail(404, 'Produit introuvable.');
      if (product.available === false) return fail(400, 'Ce produit n’est plus disponible.');

      const qty = Math.min(20, Math.max(1, Number(body.qty) || 1));
      const client_name = clean(body.client_name, 120);
      const client_phone = clean(body.client_phone, 40);
      const zone = clean(body.zone, 60);
      const dropoff_address = clean(body.dropoff_address);
      const dropoff_landmark = clean(body.dropoff_landmark);
      const dropoff_notes = clean(body.dropoff_notes, 300);
      if (!client_name || !client_phone) return fail(400, 'Indiquez votre nom et votre téléphone.');
      if (!zone || !dropoff_address || !dropoff_landmark) {
        return fail(400, 'Indiquez votre zone, votre adresse et un point de repère.');
      }

      const shopName =
        merchant.shop_name || merchant.display_name || merchant.full_name || product.shop_name || 'Boutique';
      const price = Number(product.price || 0);
      const itemsSummary = `${qty}× ${product.name}`.slice(0, 300);

      const delivery = await db.entities.Delivery.create({
        code: await uniqueDeliveryCode(db),
        tracking_token: crypto.randomUUID(),
        delivery_code: randomDigits(4),
        merchant_key: merchant.id,
        merchant_user_id: merchant.id,
        merchant_name: shopName,
        merchant_phone: clean(merchant.phone, 40),
        items: [{ product_id: product.id, name: product.name, price, qty }],
        items_summary: itemsSummary,
        items_total: price * qty,
        client_name,
        client_phone,
        zone,
        pickup_address: clean(merchant.pickup_address) || clean(merchant.zone, 60),
        pickup_landmark: shopName,
        dropoff_address,
        dropoff_landmark,
        dropoff_notes,
        package_desc: itemsSummary.slice(0, 200),
        package_size: 'petit',
        fee: ORDER_DELIVERY_FEE,
        payment_method: 'cash',
        payment_status: 'en_attente',
        status: 'en_attente',
        dispute_open: false,
      });

      await logEvent(
        db,
        delivery,
        'creation',
        'Commande en ligne',
        `${client_name} a commandé ${itemsSummary} depuis la boutique.`,
        'Client'
      );

      return Response.json({
        delivery: {
          id: delivery.id,
          code: delivery.code,
          tracking_token: delivery.tracking_token,
          delivery_code: delivery.delivery_code,
          items_summary: delivery.items_summary,
          items_total: delivery.items_total,
          fee: delivery.fee,
          shop_name: shopName,
        },
      });
    }

    if (action === 'market_home') {
      const [productsPage, users] = await Promise.all([
        db.entities.Product.filter({ available: true }, { sort: '-created_date', limit: 200 }),
        db.entities.User.list(),
      ]);
      const allUsers = Array.isArray(users) ? users : users?.items || [];
      const byId = new Map(allUsers.map((account) => [account.id, account]));

      const products = (productsPage.items || []).filter((product) => product.merchant_user_id);
      const groups = new Map();
      products.forEach((product) => {
        const key = product.merchant_user_id;
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(product);
      });

      // Rotation équitable : un produit par boutique à tour de rôle.
      const keys = [...groups.keys()];
      const interleaved = [];
      for (let index = 0; interleaved.length < products.length; index += 1) {
        keys.forEach((key) => {
          const list = groups.get(key);
          if (index < list.length) interleaved.push(list[index]);
        });
        if (index > 400) break;
      }

      const shops = [...groups.entries()].map(([merchantId, list]) => {
        const merchant = byId.get(merchantId) || {};
        return {
          id: merchantId,
          shop_name: merchant.shop_name || merchant.display_name || merchant.full_name || list[0]?.shop_name || 'Boutique',
          logo_url: merchant.shop_logo_url || '',
          zone: merchant.zone || '',
          phone: merchant.phone || '',
          products: list.length,
        };
      });

      return Response.json({
        products: interleaved.slice(0, 150).map((product) => ({
          id: product.id,
          name: product.name,
          price: Number(product.price || 0),
          category: product.category || '',
          description: product.description || '',
          image_url: product.image_url || '',
          shop_name:
            byId.get(product.merchant_user_id)?.shop_name ||
            byId.get(product.merchant_user_id)?.display_name ||
            byId.get(product.merchant_user_id)?.full_name ||
            product.shop_name ||
            'Boutique',
          shop_logo_url: byId.get(product.merchant_user_id)?.shop_logo_url || '',
          merchant_user_id: product.merchant_user_id,
        })),
        shops,
      });
    }

    if (action === 'shop_public') {
      const merchantId = clean(body.merchant_id, 80);
      if (!merchantId) return fail(400, 'Boutique introuvable.');

      const merchant = await db.entities.User.get(merchantId).catch(() => null);
      if (!merchant) return fail(404, 'Boutique introuvable.');

      const [productsPage, couriersPage, activePage] = await Promise.all([
        db.entities.Product.filter({ merchant_user_id: merchantId }, { sort: '-created_date', limit: 100 }),
        db.entities.Courier.filter({ status: 'verifie' }, { sort: '-created_date', limit: 40 }),
        db.entities.Delivery.filter({ status: { $in: ['acceptee', 'retiree', 'en_route'] } }, { limit: 100 }),
      ]);

      const busyCouriers = new Set((activePage.items || []).map((delivery) => delivery.courier_id).filter(Boolean));
      const norm = (value) =>
        String(value || '')
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9]+/g, ' ')
          .trim();
      const shopZone = norm(merchant.zone);
      const products = (productsPage.items || []).filter((product) => product.available !== false);

      const couriers = (couriersPage.items || [])
        .map((courier) => {
          const courierZone = norm(courier.zone);
          return {
            id: courier.id,
            full_name: courier.full_name,
            zone: courier.zone || '',
            vehicle: courier.vehicle || '',
            phone: courier.phone || '',
            rating: Number(courier.rating || 0),
            deliveries_count: Number(courier.deliveries_count || 0),
            has_account: Boolean(courier.user_id),
            busy: busyCouriers.has(courier.id),
            same_zone: Boolean(shopZone) && Boolean(courierZone) && (courierZone.includes(shopZone) || shopZone.includes(courierZone)),
          };
        })
        .sort((a, b) => Number(b.same_zone) - Number(a.same_zone) || Number(a.busy) - Number(b.busy) || b.rating - a.rating);

      return Response.json({
        shop: {
          id: merchant.id,
          shop_name: merchant.shop_name || merchant.display_name || merchant.full_name || 'Boutique',
          display_name: merchant.display_name || merchant.full_name || '',
          shop_logo_url: merchant.shop_logo_url || '',
          shop_cover_url: merchant.shop_cover_url || '',
          shop_tagline: merchant.shop_tagline || '',
          zone: merchant.zone || '',
          phone: merchant.phone || '',
          products: products.length,
        },
        products: products.map((product) => ({
          id: product.id,
          name: product.name,
          price: Number(product.price || 0),
          category: product.category || '',
          description: product.description || '',
          image_url: product.image_url || '',
          shop_name: product.shop_name || '',
        })),
        couriers,
      });
    }

    if (action === 'track') {
      const token = clean(body.token, 120);
      if (!token) return fail(400, 'Code de suivi manquant.');

      const byToken = await db.entities.Delivery.filter({ tracking_token: token }, { limit: 1 });
      let delivery = (byToken.items || [])[0] || null;
      const viaToken = Boolean(delivery);
      if (!delivery) {
        const byCode = await db.entities.Delivery.filter({ code: token.toUpperCase() }, { limit: 1 });
        delivery = (byCode.items || [])[0] || null;
      }
      if (!delivery) return fail(404, 'Aucune course ne correspond à ce code.');

      const events = await eventsFor(db, [delivery.id]);
      const proofs = viaToken ? await signProofs(db, [delivery]) : {};
      const disputePage = viaToken
        ? await db.entities.Dispute.filter({ delivery_id: delivery.id }, { sort: '-created_date', limit: 3 })
        : { items: [] };

      return Response.json({
        delivery: viaToken ? publicDelivery(delivery) : minimalDelivery(delivery),
        events: (events || []).map((event) => viaToken
          ? (({ actor, ...rest }) => rest)(event)
          : { type: event.type, title: event.title, created_date: event.created_date }),
        proofs,
        disputes: (disputePage.items || []).map((d) => ({
          id: d.id,
          status: d.status,
          reason: d.reason,
          details: d.details,
          created_date: d.created_date,
        })),
      });
    }

    if (action === 'open_dispute') {
      const token = clean(body.token, 120);
      const reason = clean(body.reason, 120);
      const details = clean(body.details, 400);
      if (!token || !reason) return fail(400, 'Motif requis.');

      const byToken = await db.entities.Delivery.filter({ tracking_token: token }, { limit: 1 });
      const delivery = (byToken.items || [])[0];
      if (!delivery) return fail(404, 'Course introuvable.');

      const existing = await db.entities.Dispute.filter({ delivery_id: delivery.id, status: { $in: ['ouvert', 'en_cours'] } }, { limit: 1 });
      if ((existing.items || []).length) return fail(400, 'Un litige est déjà ouvert sur cette course.');

      const dispute = await db.entities.Dispute.create({
        delivery_id: delivery.id,
        delivery_ref: delivery.code,
        opened_by: body.opened_by === 'commercant' ? 'commercant' : 'client',
        reason,
        details,
        status: 'ouvert',
      });
      await db.entities.Delivery.update(delivery.id, { dispute_open: true });
      await logEvent(db, delivery, 'litige', 'Litige ouvert', reason, 'Client');
      return Response.json({ dispute });
    }

    if (action === 'courier_roster') {
      // Public/minimal roster: never expose courier phone numbers or internal fields.
      const page = await db.entities.Courier.filter({}, { sort: '-created_date', limit: 50 });
      const couriers = (page.items || []).map((courier) => ({
        id: courier.id,
        full_name: courier.full_name,
        zone: courier.zone || '',
        vehicle: courier.vehicle || '',
        status: courier.status || 'en_attente',
        deliveries_count: Number(courier.deliveries_count || 0),
      }));
      return Response.json({ couriers });
    }

    if (action === 'courier_register' || action === 'courier_me') {
      const courierUser = await currentUser(base44);
      if (!courierUser) return fail(401, 'Connectez-vous pour continuer.');

      const existing = await resolveCourier(db, courierUser.id, null);
      if (existing) return Response.json({ courier: existing });

      const full_name =
        clean(body.full_name, 120) || clean(courierUser.display_name, 120) || clean(courierUser.full_name, 120) || 'Livreur';
      const phone = clean(body.phone, 40) || clean(courierUser.phone, 40);

      const courier = await db.entities.Courier.create({
        user_id: courierUser.id,
        full_name,
        phone,
        zone: clean(body.zone, 80) || clean(courierUser.zone, 80),
        vehicle: clean(body.vehicle, 80) || clean(courierUser.vehicle, 80),
        // Un compte créé dans les règles est opérationnel immédiatement, sans validation admin.
        status: 'verifie',
        verified_at: new Date().toISOString(),
        rating: 5,
        deliveries_count: 0,
      });
      return Response.json({ courier });
    }

    if (action === 'courier_feed') {
      const courier_id = clean(body.courier_id, 80);
      if (!courier_id) return fail(400, 'Livreur non identifié.');

      const courier = await db.entities.Courier.get(courier_id).catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      if (!courier) return fail(404, 'Livreur introuvable.');

      const availablePage = await db.entities.Delivery.filter({ status: 'en_attente' }, { sort: 'created_date', limit: 30 });
      const minePage = await db.entities.Delivery.filter(
        { courier_id, status: { $in: ['acceptee', 'retiree', 'en_route'] } },
        { sort: 'created_date', limit: 20 }
      );
      const donePage = await db.entities.Delivery.filter({ courier_id, status: 'livree' }, { sort: '-delivered_at', limit: 15 });

      const declined = new Set(courier.declined_delivery_ids || []);
      const available = (availablePage.items || [])
        .filter((d) => !declined.has(d.id))
        .map(stripSecrets);
      const mine = (minePage.items || []).map(stripSecrets);
      const done = (donePage.items || []).map(stripSecrets);
      const events = await eventsFor(db, [...mine, ...done].map((d) => d.id));
      const proofs = await signProofs(db, [...mine, ...done]);

      const today = new Date().toISOString().slice(0, 10);
      const stats = {
        today: done.filter((d) => (d.delivered_at || '').slice(0, 10) === today).length,
        earnings: done.reduce((sum, d) => sum + Number(d.fee || 0), 0),
        total: done.length,
      };

      return Response.json({ courier, available, mine, done, events, proofs, stats });
    }

    if (action === 'courier_accept') {
      const courier_id = clean(body.courier_id, 80);
      const courier = await db.entities.Courier.get(courier_id).catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      if (!courier) return fail(404, 'Livreur introuvable.');
      if (courier.status === 'suspendu') return fail(403, 'Votre compte livreur est suspendu. Contactez Trackard.');

      const delivery = await db.entities.Delivery.get(body.delivery_id || '').catch((e) =>
        e.status === 404 ? null : Promise.reject(e)
      );
      if (!delivery) return fail(404, 'Course introuvable.');
      if (delivery.status !== 'en_attente') return fail(400, 'Cette course a déjà été prise.');

      const updated = await db.entities.Delivery.update(delivery.id, {
        status: 'acceptee',
        courier_id: courier.id,
        courier_user_id: courier.user_id || '',
        courier_name: courier.full_name,
        courier_phone: courier.phone,
        accepted_at: new Date().toISOString(),
      });
      await logEvent(db, delivery, 'acceptation', 'Livreur assigné', `${courier.full_name} a accepté la course.`, 'Trackard');
      return Response.json({ delivery: updated });
    }

    if (action === 'courier_decline') {
      const courier_id = clean(body.courier_id, 80);
      const courier = await db.entities.Courier.get(courier_id).catch((e) =>
        e.status === 404 ? null : Promise.reject(e)
      );
      if (!courier) return fail(404, 'Livreur introuvable.');

      const delivery_id = clean(body.delivery_id, 80);
      if (!delivery_id) return fail(400, 'Course introuvable.');

      const refused = new Set(courier.declined_delivery_ids || []);
      refused.add(delivery_id);
      const updated = await db.entities.Courier.update(courier_id, {
        declined_delivery_ids: [...refused],
      });
      return Response.json({ declined: delivery_id, courier: updated });
    }

    if (action === 'courier_pickup') {
      const courier_id = clean(body.courier_id, 80);
      const delivery = await db.entities.Delivery.get(body.delivery_id || '').catch((e) =>
        e.status === 404 ? null : Promise.reject(e)
      );
      if (!delivery || delivery.courier_id !== courier_id) return fail(404, 'Course introuvable.');
      if (delivery.status !== 'acceptee') return fail(400, 'Le retrait ne peut pas être validé maintenant.');

      const proof = clean(body.proof_uri, 400);
      const updated = await db.entities.Delivery.update(delivery.id, {
        status: 'retiree',
        picked_at: new Date().toISOString(),
        ...(proof ? { pickup_proof_uri: proof } : {}),
      });
      await logEvent(db, delivery, 'retrait', 'Colis retiré', proof ? 'Photo du colis enregistrée.' : 'Retrait confirmé.', 'Livreur');
      return Response.json({ delivery: updated });
    }

    if (action === 'courier_enroute' || action === 'courier_location') {
      const courier_id = clean(body.courier_id, 80);
      const delivery = await db.entities.Delivery.get(body.delivery_id || '').catch((e) =>
        e.status === 404 ? null : Promise.reject(e)
      );
      if (!delivery || delivery.courier_id !== courier_id) return fail(404, 'Course introuvable.');

      const lat = Number(body.lat);
      const lng = Number(body.lng);
      const patch = {
        last_location_at: new Date().toISOString(),
        ...(Number.isFinite(lat) ? { courier_lat: lat } : {}),
        ...(Number.isFinite(lng) ? { courier_lng: lng } : {}),
      };

      if (action === 'courier_enroute') {
        if (!['retiree', 'en_route'].includes(delivery.status)) return fail(400, 'Validez d’abord le retrait du colis.');
        patch.status = 'en_route';
      }

      const updated = await db.entities.Delivery.update(delivery.id, patch);
      if (action === 'courier_enroute') {
        await logEvent(db, delivery, 'en_route', 'Livreur en route', 'Le colis se dirige vers le client.', 'Livreur');
      }
      return Response.json({ delivery: updated });
    }

    if (action === 'courier_deliver') {
      const courier_id = clean(body.courier_id, 80);
      const code = clean(body.code, 10).replace(/\D/g, '');
      const delivery = await db.entities.Delivery.get(body.delivery_id || '').catch((e) =>
        e.status === 404 ? null : Promise.reject(e)
      );
      if (!delivery || delivery.courier_id !== courier_id) return fail(404, 'Course introuvable.');
      if (delivery.status === 'livree') return fail(400, 'Cette course est déjà livrée.');
      if (!['retiree', 'en_route'].includes(delivery.status)) return fail(400, 'Le colis n’a pas encore été retiré.');
      if (!code || code !== delivery.delivery_code) return fail(400, 'Code de remise incorrect. Demandez-le au client.');

      const proof = clean(body.proof_uri, 400);
      const updated = await db.entities.Delivery.update(delivery.id, {
        status: 'livree',
        delivered_at: new Date().toISOString(),
        payment_status: 'libere',
        ...(proof ? { delivery_proof_uri: proof } : {}),
      });

      const courier = await db.entities.Courier.get(courier_id).catch(() => null);
      if (courier) {
        await db.entities.Courier.update(courier_id, { deliveries_count: Number(courier.deliveries_count || 0) + 1 });
      }

      await logEvent(db, delivery, 'remise', 'Colis remis', 'Code de remise validé, paiement libéré.', 'Trackard');
      return Response.json({ delivery: updated });
    }

    if (action === 'work_history') {
      const courierAccount = await resolveCourier(db, user.id, null);
      // Le rôle déclaré à l'inscription fait foi ; le profil livreur n'est qu'un repli.
      const isCourier = user.account_type === 'livreur' || (!user.account_type && Boolean(courierAccount));
      const query = isCourier
        ? { courier_id: courierAccount?.id || 'compte-sans-profil' }
        : { merchant_user_id: user.id };

      const page = await db.entities.Delivery.filter(query, { sort: '-created_date', limit: 200 });
      const items = (page.items || []).map(stripSecrets);
      const events = await eventsFor(db, items.map((d) => d.id));
      const delivered = items.filter((d) => d.status === 'livree');
      const active = items.filter((d) => ['en_attente', 'acceptee', 'retiree', 'en_route'].includes(d.status));

      return Response.json({
        role: isCourier ? 'livreur' : 'commercant',
        items,
        events,
        stats: {
          total: items.length,
          active: active.length,
          delivered: delivered.length,
          cancelled: items.filter((d) => d.status === 'annulee').length,
          amount: delivered.reduce((sum, d) => sum + Number(d.fee || 0), 0),
        },
      });
    }

    if (action === 'admin_accounts') {
      const [users, deliveriesPage, productsPage, couriersPage] = await Promise.all([
        db.entities.User.list(),
        db.entities.Delivery.filter({}, { sort: '-created_date', limit: 300 }),
        db.entities.Product.filter({}, { limit: 300 }),
        db.entities.Courier.filter({}, { limit: 200 }),
      ]);
      const allUsers = (Array.isArray(users) ? users : users?.items || []).slice().sort(
        (a, b) => new Date(b.created_date || 0) - new Date(a.created_date || 0)
      );
      const deliveries = deliveriesPage.items || [];
      const products = productsPage.items || [];
      const couriers = couriersPage.items || [];

      const tally = (records, field) =>
        records.reduce((map, record) => {
          const key = record[field];
          if (key) map[key] = (map[key] || 0) + 1;
          return map;
        }, {});
      const asMerchant = tally(deliveries, 'merchant_user_id');
      const asCourier = tally(deliveries, 'courier_user_id');
      const productCount = tally(products, 'merchant_user_id');
      const courierByUser = couriers.reduce((map, courier) => {
        if (courier.user_id) map[courier.user_id] = courier;
        return map;
      }, {});

      const accounts = allUsers.map((account) => ({
        id: account.id,
        email: account.email || '',
        full_name: account.full_name || '',
        display_name: account.display_name || '',
        phone: account.phone || '',
        role: account.role || 'user',
        account_type: account.account_type || '',
        shop_name: account.shop_name || '',
        zone: account.zone || '',
        courier_status: account.role === 'admin' ? '' : courierByUser[account.id]?.status || '',
        created_date: account.created_date,
        deliveries_as_merchant: asMerchant[account.id] || 0,
        deliveries_as_courier: asCourier[account.id] || 0,
        products: productCount[account.id] || 0,
      }));

      return Response.json({ accounts, total: accounts.length });
    }

    if (action === 'admin_delete_account') {
      const targetId = clean(body.user_id, 80);
      if (!targetId) return fail(400, 'Compte introuvable.');
      if (targetId === user.id) return fail(400, 'Vous ne pouvez pas supprimer votre propre compte.');

      const target = await db.entities.User.get(targetId).catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      if (!target) return fail(404, 'Compte introuvable.');

      const [asMerchantPage, asCourierPage] = await Promise.all([
        db.entities.Delivery.filter({ merchant_user_id: targetId }, { limit: 200 }),
        db.entities.Delivery.filter({ courier_user_id: targetId }, { limit: 200 }),
      ]);
      const deliveryIds = [
        ...new Set([...(asMerchantPage.items || []), ...(asCourierPage.items || [])].map((d) => d.id)),
      ];

      if (deliveryIds.length) {
        await Promise.all([
          db.entities.DeliveryEvent.deleteMany({ delivery_id: { $in: deliveryIds } }),
          db.entities.Dispute.deleteMany({ delivery_id: { $in: deliveryIds } }),
        ]);
        await db.entities.Delivery.deleteMany({ id: { $in: deliveryIds } });
      }
      await Promise.all([
        db.entities.Product.deleteMany({ merchant_user_id: targetId }),
        db.entities.Courier.deleteMany({ user_id: targetId }),
      ]);

      await db.entities.User.delete(targetId);
      return Response.json({ deleted: targetId, deliveries: deliveryIds.length });
    }

    if (action === 'admin_overview') {
      const [deliveriesPage, couriersPage, disputesPage] = await Promise.all([
        db.entities.Delivery.filter({}, { sort: '-created_date', limit: 80 }),
        db.entities.Courier.filter({}, { sort: '-created_date', limit: 50 }),
        db.entities.Dispute.filter({}, { sort: '-created_date', limit: 40 }),
      ]);
      const deliveries = deliveriesPage.items || [];
      const events = await eventsFor(db, deliveries.map((d) => d.id));
      const stats = {
        active: deliveries.filter((d) => ['en_attente', 'acceptee', 'retiree', 'en_route'].includes(d.status)).length,
        delivered: deliveries.filter((d) => d.status === 'livree').length,
        unassigned: deliveries.filter((d) => d.status === 'en_attente').length,
        escrow: deliveries.filter((d) => d.payment_status === 'sequestre').reduce((s, d) => s + Number(d.fee || 0), 0),
        released: deliveries.filter((d) => d.payment_status === 'libere').reduce((s, d) => s + Number(d.fee || 0), 0),
        disputes: (disputesPage.items || []).filter((d) => d.status !== 'resolu').length,
      };
      return Response.json({
        deliveries,
        couriers: couriersPage.items || [],
        disputes: disputesPage.items || [],
        events,
        stats,
      });
    }

    if (action === 'admin_validate_courier') {
      const courier = await db.entities.Courier.get(body.courier_id || '').catch((e) =>
        e.status === 404 ? null : Promise.reject(e)
      );
      if (!courier) return fail(404, 'Livreur introuvable.');
      const status = ['verifie', 'suspendu'].includes(body.status) ? body.status : 'verifie';
      const courierUpdated = await db.entities.Courier.update(courier.id, {
        status,
        ...(status === 'verifie' ? { verified_at: new Date().toISOString() } : {}),
      });
      return Response.json({ courier: courierUpdated });
    }

    if (action === 'admin_resolve_dispute') {
      const dispute = await db.entities.Dispute.get(body.dispute_id || '').catch((e) =>
        e.status === 404 ? null : Promise.reject(e)
      );
      if (!dispute) return fail(404, 'Litige introuvable.');
      const updated = await db.entities.Dispute.update(dispute.id, {
        status: 'resolu',
        resolution: clean(body.resolution, 300),
      });
      if (dispute.delivery_id) {
        await db.entities.Delivery.update(dispute.delivery_id, { dispute_open: false }).catch(() => null);
      }
      return Response.json({ dispute: updated });
    }

    return fail(400, 'Action inconnue.');
  } catch (error) {
    return safeError(error);
  }
}