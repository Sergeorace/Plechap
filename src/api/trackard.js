import { base44 } from '@/api/base44Client';

export async function callTrackard(action, payload = {}) {
  const response = await base44.functions.invoke('trackard', { action, ...payload });
  return response.data;
}

export async function uploadProof(file) {
  const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
  return file_uri;
}

export const apiError = (error) =>
  error?.response?.data?.error || error?.data?.error || error?.message || 'Une erreur est survenue.';

const MERCHANT_KEY = 'trackard.merchant';
const COURIER_KEY = 'trackard.courier';

export function loadMerchant() {
  try {
    return JSON.parse(localStorage.getItem(MERCHANT_KEY) || 'null');
  } catch {
    return null;
  }
}

export function saveMerchant(merchant) {
  localStorage.setItem(MERCHANT_KEY, JSON.stringify(merchant));
}

export function loadCourier() {
  try {
    return JSON.parse(localStorage.getItem(COURIER_KEY) || 'null');
  } catch {
    return null;
  }
}

export function saveCourier(courier) {
  localStorage.setItem(COURIER_KEY, JSON.stringify(courier));
}

export function clearCourier() {
  localStorage.removeItem(COURIER_KEY);
}

export const newMerchantKey = () =>
  `m_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;