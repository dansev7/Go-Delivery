import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useVisitor } from '@shared/session';
import { getFavorites, setFavorite } from './data';

type Favorites = { liked: number[]; like: (id: number, on: boolean) => void };
const Context = createContext<Favorites>({ liked: [], like: () => {} });
export const useFavorites = () => useContext(Context);

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const { user } = useVisitor();
  const [saved, setSaved] = useState<{ of: number; ids: number[] }>();
  const id = user?.user_id;
  useEffect(() => { if (id) getFavorites().then((ids) => setSaved({ of: id, ids }), () => {}); }, [id]);
  const like = useCallback((place: number, on: boolean) => {
    const change = (yes: boolean) => setSaved((s) => s && { ...s, ids: yes ? [place, ...s.ids.filter((x) => x !== place)] : s.ids.filter((x) => x !== place) });
    change(on);
    setFavorite(place, on).catch(() => change(!on)); // back when the server did not hear it
  }, []);
  const value = useMemo(() => ({ liked: saved && saved.of === id ? saved.ids : [], like }), [saved, id, like]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
