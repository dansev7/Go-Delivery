import { useState } from 'react';
import { errorText } from '@shared/api';
import { useToast } from '@shared/ui';

/** Runs a change, says how it went, and tells whether it worked */
export function useSave() {
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const save = async (work: () => Promise<unknown>, done: string) => {
    setBusy(true);
    try {
      await work();
      toast(done);
      return true;
    } catch (e) {
      toast(errorText(e), true);
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { busy, save };
}
