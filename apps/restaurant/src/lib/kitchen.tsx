// The manager's restaurant and the orders it is working on, kept up to date for every page
import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { useLive } from '@shared/useLive';
import { useLoad } from '@shared/useLoad';
import { Waiting } from '@shared/ui';
import { useRinging } from './bell';
import { getActive, getRestaurant, type Order, type Restaurant } from './data';

type Kitchen = { restaurant: Restaurant | null; orders: Order[]; error?: string; reload: () => Promise<void> };
const Context = createContext<Kitchen | null>(null);
export const useKitchen = () => useContext(Context)!;
/** For pages that only exist once there is a restaurant */
export const useRestaurant = () => useKitchen().restaurant!;

export function KitchenProvider({ children }: { children: ReactNode }) {
  const { data, error, reload } = useLoad(async () => {
    const restaurant = await getRestaurant();
    return { restaurant, orders: restaurant ? await getActive(restaurant.restaurant_id) : [] };
  }, '', 15000, true);
  useLive(() => void reload());
  const kitchen = useMemo(() => data && { ...data, error, reload }, [data, error, reload]);

  const waiting = data?.orders.filter((o) => o.order_status === 'pending').length ?? 0;
  useRinging(data?.orders.filter((o) => o.order_status === 'pending').map((o) => o.order_id).join() ?? '');
  useEffect(() => {
    // Seen from another tab too
    const icon = document.querySelector<HTMLLinkElement>('link[rel=icon]');
    if (icon) icon.href = waiting ? '/icon-new.svg' : '/icon.svg';
  }, [waiting]);

  return kitchen ? <Context.Provider value={kitchen}>{children}</Context.Provider> : <main><Waiting error={error} retry={reload} /></main>;
}
