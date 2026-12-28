// Where to bring the food, and the restaurants the customer likes: kept for all screens
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useSession } from '@shared/session';
import { getAddresses, getFavorites, setFavorite, type Address } from './api';

type Places = {
  addresses: Address[]; address: Address | null; choose: (address: Address) => void; reloadAddresses: () => Promise<Address[]>;
  favorites: number[]; like: (restaurantId: number, on: boolean) => Promise<void>;
};
const Context = createContext<Places | null>(null);

export function PlacesProvider({ children }: { children: ReactNode }) {
  const { signedIn } = useSession();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [chosen, setChosen] = useState<number>();
  const [favorites, setFavorites] = useState<number[]>([]);

  const reloadAddresses = useCallback(async () => {
    const list = await getAddresses();
    setAddresses(list);
    return list;
  }, []);

  useEffect(() => {
    if (!signedIn) { setAddresses([]); setFavorites([]); setChosen(undefined); return; }
    reloadAddresses().catch(() => {}); // offline: the screens say so themselves
    getFavorites().then(setFavorites, () => {});
  }, [signedIn, reloadAddresses]);

  const like = useCallback(async (id: number, on: boolean) => {
    const change = (yes: boolean) => setFavorites((list) => (yes ? [id, ...list.filter((f) => f !== id)] : list.filter((f) => f !== id)));
    change(on); // at once; back again when the server did not hear it
    try { await setFavorite(id, on); } catch { change(!on); }
  }, []);

  const value = useMemo<Places>(() => ({
    addresses, reloadAddresses, favorites, like,
    address: addresses.find((a) => a.address_id === chosen) ?? addresses[0] ?? null,
    choose: (a) => setChosen(a.address_id),
  }), [addresses, chosen, favorites, like, reloadAddresses]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export const usePlaces = () => {
  const places = useContext(Context);
  if (!places) throw new Error('usePlaces needs a PlacesProvider');
  return places;
};
