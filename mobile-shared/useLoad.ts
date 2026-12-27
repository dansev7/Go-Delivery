import { useCallback, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { errorText } from './api';

/**
 * Loads data when a screen opens and each time it is shown again. With `every`,
 * it also reloads on that interval, but only while the screen and app are open.
 */
export function useLoad<T>(load: () => Promise<T>, { every }: { every?: number } = {}) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState<string>();
  const [refreshing, setRefreshing] = useState(false);
  const latest = useRef(load);
  latest.current = load;

  const reload = useCallback(async () => {
    try {
      setData(await latest.current());
      setError(undefined);
    } catch (e) {
      setError(errorText(e, 'Something went wrong. Please try again.'));
    }
  }, []);

  useFocusEffect(useCallback(() => {
    reload();
    if (!every) return undefined;
    const timer = setInterval(() => { if (AppState.currentState !== 'background') reload(); }, every);
    return () => clearInterval(timer);
  }, [reload, every]));

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  }, [reload]);

  return { data, error, refreshing, reload, refresh };
}
