export function normalizeZone(value) {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function deliveryZoneText(delivery) {
  return normalizeZone(
    [
      delivery?.zone,
      delivery?.dropoff_landmark,
      delivery?.dropoff_address,
      delivery?.dropoff_notes,
      delivery?.pickup_landmark,
      delivery?.pickup_address,
    ]
      .filter(Boolean)
      .join(' ')
  );
}

export function matchesZone(delivery, zone) {
  const target = normalizeZone(zone);
  if (!target) return true;
  const haystack = deliveryZoneText(delivery);
  // Chaque mot de la zone doit apparaître dans la zone déclarée ou l'adresse de la course.
  return target.split(' ').filter(Boolean).every((token) => haystack.includes(token));
}