import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

// jsdom has no layout, matchMedia or scrollIntoView; give the app harmless stand-ins.
window.matchMedia ??= (q) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
Element.prototype.scrollIntoView ??= () => {};
window.requestAnimationFrame = (fn) => setTimeout(fn, 0);

afterEach(() => { cleanup(); sessionStorage.clear(); localStorage.clear(); document.documentElement.removeAttribute('data-theme'); });
