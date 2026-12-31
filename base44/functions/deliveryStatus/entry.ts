import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Service de statuts en temps réel : ne renvoie qu'un instantané minimal
// (statut, paiement, position) et répond « inchangé » quand rien n'a bougé,
// pour que les pages puissent interroger souvent sans coût ni rechargement lourd.

const MAX_IDS = 100;

const clean = (value, max = 120) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

const brief = (delivery) => ({
  id: delivery.id,
  code: delivery.code || '',
  status: delivery.status || 'en_attente',
  payment_status: delivery.payment_status || 'en_attente',
  dispute_open: Boolean(delivery.dispute_open),
  courier_name: delivery.courier_name || '',
  courier_phone: delivery.courier_phone || '',
  courier_lat: typeof delivery.courier_lat === 'number' ? delivery.courier_lat : null,
  courier_lng: typeof delivery.courier_lng === 'number' ? delivery.courier_lng : null,
  last_location_at: delivery.last_location_at || '',
  accepted_at: delivery.accepted_at || '',
  picked_at: delivery.picked_at || '',
  delivered_at: delivery.delivered_at || '',
});

// Code-only tracking (short, guessable code): status-only snapshot without PII.
const restrictedBrief = (delivery) => ({
  id: delivery.id,
  code: delivery.code || '',
  status: delivery.status || 'en_attente',
  payment_status: delivery.payment_status || 'en_attente',
  dispute_open: Boolean(delivery.dispute_open),
  accepted_at: delivery.accepted_at || '',
  picked_at: delivery.picked_at || '',
  delivered_at: delivery.delivered_at || '',
  restricted: true,
});

const versionOf = (delivery) =>
  [
    delivery.status || '',
    delivery.payment_status || '',
    delivery.dispute_open ? '1' : '0',
    delivery.last_location_at || '',
    delivery.updated_date || '',
  ].join('|');

const canReadDelivery = (user, delivery) => {
  if (!user) return false;
  if (user.role === 'admin') return true;
  return delivery.merchant_user_id === user.id || delivery.courier_user_id === user.id;
};

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e?.status === 401 ? null : Promise.reject(e)));

    const body = await req.json().catch(() => ({}));
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return Response.json({ error: 'Requête invalide.' }, { status: 400 });
    }
    const action = clean(body.action, 40);
    const db = base44.entities;

    if (action === 'watch') {
      const token = clean(body.token);
      const code = clean(body.code, 32);
      const id = clean(body.id, 80);
      if (!token && !code && !id) return Response.json({ error: 'Course non identifiée.' }, { status: 400 });

      let delivery = null;
      let privilegedView = false;
      // Prefer unguessable tracking token for full public tracking.
      if (token) {
        const page = await db.Delivery.filter({ tracking_token: token }, { limit: 1 });
        delivery = (page.items || [])[0] || null;
        privilegedView = Boolean(delivery);
        if (!delivery && code) {
          const byCode = await db.Delivery.filter({ code: code.toUpperCase() }, { limit: 1 });
          delivery = (byCode.items || [])[0] || null;
        }
      } else if (id) {
        // Internal ID lookups require authentication and ownership/admin.
        if (!user) return Response.json({ error: 'Connexion requise.' }, { status: 401 });
        delivery = await db.Delivery.get(id).catch((e) => (e?.status === 404 ? null : Promise.reject(e)));
        if (delivery && !canReadDelivery(user, delivery)) {
          return Response.json({ error: 'Accès refusé.' }, { status: 403 });
        }
        privilegedView = Boolean(delivery);
      } else {
        // Code-only lookup supports the customer tracking UX; returns status only.
        const page = await db.Delivery.filter({ code: code.toUpperCase() }, { limit: 1 });
        delivery = (page.items || [])[0] || null;
      }
      if (!delivery) return Response.json({ error: 'Aucune course ne correspond à ce code.' }, { status: 404 });

      const version = versionOf(delivery);
      if (body.since && typeof body.since === 'string' && body.since === version) {
        return Response.json({ unchanged: true, version });
      }
      return Response.json({ unchanged: false, version, delivery: privilegedView ? brief(delivery) : restrictedBrief(delivery) });
    }

    if (action === 'many') {
      if (!user) return Response.json({ error: 'Connexion requise.' }, { status: 401 });
      const ids = Array.isArray(body.ids)
        ? [...new Set(body.ids.filter((value) => typeof value === 'string' && /^[a-zA-Z0-9_-]{1,80}$/.test(value)))].slice(0, MAX_IDS)
        : [];
      if (!ids.length) return Response.json({ changed: false, versions: {} });

      const page = await db.Delivery.filter({ id: { $in: ids } }, { limit: MAX_IDS });
      const versions = {};
      for (const delivery of page.items || []) {
        if (canReadDelivery(user, delivery)) versions[delivery.id] = versionOf(delivery);
      }

      const known = body.versions && typeof body.versions === 'object' && !Array.isArray(body.versions) ? body.versions : {};
      const changed = ids.some((deliveryId) => !versions[deliveryId] || versions[deliveryId] !== known[deliveryId]);
      return Response.json({ changed, versions });
    }

    return Response.json({ error: 'Action inconnue.' }, { status: 400 });
  } catch (_error) {
    return Response.json({ error: 'Une erreur interne est survenue.' }, { status: 500 });
  }
}