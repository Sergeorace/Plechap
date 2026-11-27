import { useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { pollStatus, watchStatus } from '@/api/status';

// Suivi temps réel d'une course : un mini-instantané (statut + position) remplace
// le rechargement complet, et les événements de la base déclenchent la mise à jour
// immédiate. Le rechargement lourd n'a lieu que si le statut change vraiment.
export default function useDeliveryLive({ token, code, id, onSnapshot, onStatusChange, intervalMs = 10000 }) {
  const snapshotRef = useRef(onSnapshot);
  const statusChangeRef = useRef(onStatusChange);
  snapshotRef.current = onSnapshot;
  statusChangeRef.current = onStatusChange;
  const versionRef = useRef(null);
  const statusRef = useRef(null);

  useEffect(() => {
    if (!token && !code && !id) return undefined;
    let stopped = false;
    let lastCall = 0;

    const refresh = async () => {
      if (stopped) return;
      lastCall = Date.now();
      try {
        const res = await watchStatus({ token, code, id, since: versionRef.current });
        if (stopped || !res || res.unchanged) return;
        versionRef.current = res.version;
        const brief = res.delivery;
        snapshotRef.current?.(brief);
        if (statusRef.current && brief.status !== statusRef.current) statusChangeRef.current?.(brief);
        statusRef.current = brief.status;
      } catch (e) {
        // réseau instable : la prochaine interrogation reprend
      }
    };

    const trigger = () => {
      if (Date.now() - lastCall < 1200) return;
      refresh();
    };

    refresh();
    const timer = setInterval(refresh, intervalMs);

    let unsubscribe = () => {};
    if (id) {
      try {
        unsubscribe =
          base44.entities.Delivery.subscribe((event) => {
            if (event?.data?.id === id) trigger();
          }) || unsubscribe;
      } catch (e) {
        unsubscribe = () => {};
      }
    }

    return () => {
      stopped = true;
      clearInterval(timer);
      unsubscribe();
    };
  }, [token, code, id, intervalMs]);
}

// Version liste : n'appelle onChange (rechargement complet) que si un statut a bougé.
export function useDeliveriesLive({ ids = [], onChange, intervalMs = 20000 }) {
  const changeRef = useRef(onChange);
  changeRef.current = onChange;
  const versionsRef = useRef({});
  const primedRef = useRef(false);
  const idsKey = ids.join(',');

  useEffect(() => {
    if (!idsKey) return undefined;
    let stopped = false;

    const tick = async () => {
      try {
        const res = await pollStatus(idsKey.split(','), versionsRef.current);
        if (stopped || !res) return;
        if (res.changed) {
          versionsRef.current = res.versions || {};
          if (primedRef.current) changeRef.current?.();
        }
        primedRef.current = true;
      } catch (e) {
        // prochain cycle
      }
    };

    tick();
    const timer = setInterval(tick, intervalMs);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [idsKey, intervalMs]);
}