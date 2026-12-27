// Rings when an order arrives, and again until it is answered.
// Browsers stay silent until the person has clicked somewhere on the page.
import { useEffect, useSyncExternalStore } from 'react';

const KEY = 'sound';
const AGAIN = 20000;
const audio = new AudioContext();
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((listener) => listener());

const isOn = () => localStorage.getItem(KEY) !== 'off' && audio.state === 'running';
audio.addEventListener('statechange', changed);
const wake = () => { if (audio.state !== 'running') void audio.resume(); };
document.addEventListener('pointerdown', wake);
document.addEventListener('keydown', wake);

const ring = () => {
  if (!isOn()) return;
  [880, 1174.7, 880, 1174.7].forEach((pitch, i) => {
    const at = audio.currentTime + i * 0.22;
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    tone.frequency.value = pitch;
    volume.gain.setValueAtTime(0.0001, at);
    volume.gain.exponentialRampToValueAtTime(0.5, at + 0.02);
    volume.gain.exponentialRampToValueAtTime(0.0001, at + 0.4);
    tone.connect(volume).connect(audio.destination);
    tone.start(at);
    tone.stop(at + 0.42);
  });
};

export const useSound = () => useSyncExternalStore((listener) => { listeners.add(listener); return () => listeners.delete(listener); }, isOn);
export const setSound = async (on: boolean) => {
  localStorage.setItem(KEY, on ? 'on' : 'off');
  if (on) await audio.resume();
  changed();
  if (on) ring(); // so they hear how loud it is
};

/** `waiting` lists the orders nobody has answered yet */
export function useRinging(waiting: string) {
  useEffect(() => {
    if (!waiting) return;
    ring();
    const timer = setInterval(ring, AGAIN);
    return () => clearInterval(timer);
  }, [waiting]);
}
