import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Mock mínimo de localStorage y window para entorno Node en Vitest
const store: Record<string, string> = {};
vi.stubGlobal('localStorage', {
  getItem: (k: string) => store[k] ?? null,
  setItem: (k: string, v: string) => { store[k] = v; },
  removeItem: (k: string) => { delete store[k]; },
});
vi.stubGlobal('window', {
  setTimeout: globalThis.setTimeout,
  clearTimeout: globalThis.clearTimeout,
  dispatchEvent: vi.fn(),
});
vi.stubGlobal('CustomEvent', class {
  type: string;
  constructor(type: string) { this.type = type; }
});

import { api } from './api';

describe('Cliente HTTP Datrah Core ERP (src/api.ts)', () => {
  beforeEach(() => {
    for (const key of Object.keys(store)) delete store[key];
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('envía token Bearer desde localStorage y retorna JSON en respuesta 200', async () => {
    store['currentUser'] = JSON.stringify({ token: 'jwt-test-123' });
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ periodo: '2026-12', ivaAPagar: 19000 }),
    });
    vi.stubGlobal('fetch', mockFetch);

    const res = await api.getResumenF29(2026, 12);
    expect(res.periodo).toBe('2026-12');
    expect(res.ivaAPagar).toBe(19000);
    expect(mockFetch).toHaveBeenCalledTimes(1);
    const [, init] = mockFetch.mock.calls[0];
    expect((init.headers as Record<string, string>)['Authorization']).toBe('Bearer jwt-test-123');
  });

  it('maneja HTTP 429 Too Many Requests con mensaje claro en español', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false,
      status: 429,
      statusText: 'Too Many Requests',
      json: async () => ({ error: 'Límite de solicitudes excedido.' }),
    }));

    await expect(api.getFinanzasResumen()).rejects.toThrow('Límite de solicitudes excedido.');
  });

  it('limpia sesión en localStorage y dispara evento al recibir HTTP 401', async () => {
    store['currentUser'] = JSON.stringify({ token: 'expired-token' });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      statusText: 'Unauthorized',
      json: async () => ({ message: 'No autorizado' }),
    }));

    await expect(api.getContratosMsp()).rejects.toThrow('No autorizado');
    expect(store['currentUser']).toBeUndefined();
    expect((window.dispatchEvent as any)).toHaveBeenCalled();
  });
});
