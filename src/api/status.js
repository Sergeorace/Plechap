import { base44 } from '@/api/base44Client';

export async function watchStatus({ token, code, id, since }) {
  const response = await base44.functions.invoke('deliveryStatus', { action: 'watch', token, code, id, since });
  return response.data;
}

export async function pollStatus(ids, versions) {
  const response = await base44.functions.invoke('deliveryStatus', { action: 'many', ids, versions });
  return response.data;
}