jest.mock('../src/config/api', () => ({ BASE_URL: 'http://api.test' }));

import { createPoli, getPoli } from '../src/services/poliService';

const makeResponse = ({ ok = true, status = 200, json }) => ({
  ok,
  status,
  json: jest.fn().mockResolvedValue(json),
});

describe('poliService', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    global.fetch = jest.fn();
  });

  afterEach(() => {
    if (originalFetch) {
      global.fetch = originalFetch;
    } else {
      delete global.fetch;
    }
  });

  test('returns JSON success responses', async () => {
    const body = { status: 'success', data: [{ id: 1, nama_poli: 'Poli Umum' }] };
    global.fetch.mockResolvedValue(makeResponse({ json: body }));

    await expect(getPoli()).resolves.toEqual(body.data);
  });

  test('reports non-JSON responses clearly and preserves HTTP status', async () => {
    global.fetch.mockResolvedValue({
      ok: false,
      status: 500,
      json: jest.fn().mockRejectedValue(new SyntaxError('Unexpected token')),
    });

    await expect(getPoli()).rejects.toMatchObject({
      message: 'Respons server bukan JSON. Periksa error PHP.',
      status: 500,
    });
  });

  test('preserves 409 status and maps missing field to nama_poli', async () => {
    global.fetch.mockResolvedValue(makeResponse({
      ok: false,
      status: 409,
      json: { status: 'error', message: 'Nama poli sudah digunakan' },
    }));

    await expect(createPoli('Poli Umum', '')).rejects.toMatchObject({
      message: 'Nama poli sudah digunakan',
      status: 409,
      field: 'nama_poli',
    });
  });

  test('preserves a field supplied by the server', async () => {
    global.fetch.mockResolvedValue(makeResponse({
      ok: false,
      status: 409,
      json: {
        status: 'error',
        message: 'Nama poli sudah digunakan',
        field: 'server_field',
      },
    }));

    await expect(createPoli('Poli Umum', '')).rejects.toMatchObject({
      status: 409,
      field: 'server_field',
    });
  });

  test('preserves 422 per-field errors', async () => {
    const errors = {
      nama_poli: 'Format tidak valid',
      lokasi: 'Lokasi terlalu panjang',
    };
    global.fetch.mockResolvedValue(makeResponse({
      ok: false,
      status: 422,
      json: { status: 'error', message: 'Input tidak valid', errors },
    }));

    await expect(createPoli('bad', 'x'.repeat(151))).rejects.toMatchObject({
      message: 'Input tidak valid',
      status: 422,
      errors,
    });
  });

  test('uses the server message for general errors', async () => {
    global.fetch.mockResolvedValue(makeResponse({
      ok: false,
      status: 500,
      json: { status: 'error', message: 'Koneksi database gagal' },
    }));

    await expect(getPoli()).rejects.toMatchObject({
      message: 'Koneksi database gagal',
      status: 500,
    });
  });

  test('uses a fallback message when the server omits one', async () => {
    global.fetch.mockResolvedValue(makeResponse({
      ok: false,
      status: 500,
      json: { status: 'error' },
    }));

    await expect(getPoli()).rejects.toMatchObject({
      message: 'Terjadi kesalahan pada server',
      status: 500,
    });
  });
});
