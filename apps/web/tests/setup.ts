import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';

// What a browser has and jsdom lacks
window.matchMedia ??= ((query: string) => ({ matches: false, media: query, addEventListener: () => {}, removeEventListener: () => {} })) as unknown as typeof window.matchMedia;
HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.open = true; };
HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.open = false; };
Element.prototype.scrollIntoView ??= () => {};
window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;

afterEach(() => { cleanup(); localStorage.clear(); });
