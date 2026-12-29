import { BASE_URL } from '../config/api';

function responseError(message, response, json, conflictField) {
  const error = new Error(message);
  error.status = response.status;

  if (json?.field !== undefined) {
    error.field = json.field;
  } else if (response.status === 409 && conflictField) {
    error.field = conflictField;
  }

  if (json?.errors !== undefined) {
    error.errors = json.errors;
  }

  return error;
}

async function request(url, options, { conflictField } = {}) {
  const res = await fetch(url, options);
  let json;
  try {
    json = await res.json();
  } catch {
    throw responseError(
      'Respons server bukan JSON. Periksa error PHP.',
      res,
      null,
      conflictField,
    );
  }

  if (!res.ok || json?.status !== 'success') {
    throw responseError(
      json?.message || 'Terjadi kesalahan pada server',
      res,
      json,
      conflictField,
    );
  }
  return json;
}

const q = encodeURIComponent;

// READ - semua poli
export const getPoli = async () =>
  (await request(`${BASE_URL}/poli/index.php`)).data;

// READ - cari berdasarkan nama (API mengembalikan 1 objek)
export const searchPoli = async (kata) =>
  (await request(`${BASE_URL}/poli/index.php?id=${q('%' + kata + '%')}`)).data;

// CREATE - body JSON
export const createPoli = (nama_poli, lokasi) =>
  request(`${BASE_URL}/poli/create.php`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nama_poli, lokasi }),
  }, { conflictField: 'nama_poli' });

// UPDATE - parameter lewat query string
export const updatePoli = (id, nama_poli, lokasi) =>
  request(
    `${BASE_URL}/poli/update.php?id=${id}&nama_poli=${q(nama_poli)}&lokasi=${q(lokasi)}`,
    { method: 'POST' },
    { conflictField: 'nama_poli' }
  );

// DELETE - parameter lewat query string
export const deletePoli = (id) =>
  request(`${BASE_URL}/poli/delete.php?id=${id}`, { method: 'POST' });
