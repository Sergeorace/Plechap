import { getAccessToken } from '@base44/sdk';

const isNode = typeof window === 'undefined';

const isClearAccessTokenRequested = () =>
	!isNode && new URLSearchParams(window.location.search).get("clear_access_token") === 'true';

const clearStoredAccessToken = () => {
	window.localStorage.removeItem('base44_access_token');
	window.localStorage.removeItem('token');
}

const getAppParams = () => {
	if (isClearAccessTokenRequested()) {
		clearStoredAccessToken();
	}
	return {
		appId: import.meta.env.VITE_BASE44_APP_ID,
		token: getAccessToken(),
		functionsVersion: (!isNode && new URLSearchParams(window.location.search).get("functions_version")?.trim()) || import.meta.env.VITE_BASE44_FUNCTIONS_VERSION,
		appBaseUrl: import.meta.env.VITE_BASE44_APP_BASE_URL,
	}
}


const params = getAppParams();
const isValidAppId = (value) => /^[a-f0-9]{24}$/i.test(String(value || ''));
if (typeof window !== 'undefined') {
  const missing = [];
  if (!params.appId) missing.push('VITE_BASE44_APP_ID');
  if (missing.length) console.error('[config] Missing required environment variable(s): ' + missing.join(', '));
  if (params.appId && !isValidAppId(params.appId)) console.error('[config] VITE_BASE44_APP_ID has an invalid format.');
}
export const appParams = { ...params };
