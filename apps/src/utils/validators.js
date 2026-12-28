const str = (v) => (v === undefined || v === null ? '' : String(v)).trim();

export const required = (label) =>
  (v) => str(v) === ''
    ? (label ? `${label} wajib diisi` : 'Wajib diisi')
    : '';

export const exactDigits = (label, n) => (v) => {
  const value = String(v ?? '');
  return /^\d+$/.test(value) && value.length === n
    ? ''
    : `${label} harus ${n} digit angka`;
};

export const positiveInt = (label) => (v) => {
  const value = String(v ?? '');
  return /^\d+$/.test(value) && Number(value) > 0
    ? ''
    : `${label} harus bilangan bulat lebih dari 0`;
};

export const isDate = (label) => (v) => {
  const value = str(v);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return `${label} berformat YYYY-MM-DD`;
  const d = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value
    ? `${label} bukan tanggal yang valid`
    : '';
};

export const minLength = (n, message) => (v) =>
  str(v) !== '' && str(v).length < n
    ? (message || `Minimal ${n} karakter`)
    : '';

export const maxLength = (n, message) => (v) =>
  str(v).length > n
    ? (message || `Maksimal ${n} karakter`)
    : '';

export const pattern = (regex, message = 'Format tidak valid') => (v) => {
  const value = str(v);
  if (value === '') return '';
  const copy = new RegExp(regex.source, regex.flags);
  return copy.test(value) ? '' : message;
};

export const oneOf = (list, message = 'Pilih salah satu pilihan yang tersedia') => (v) => {
  const value = str(v);
  return value !== '' && !list.includes(value) ? message : '';
};

export const inRange = (min, max, message) => (v) => {
  const value = str(v);
  if (value === '') return '';
  const valid = /^-?\d+$/.test(value)
    && Number(value) >= min
    && Number(value) <= max;
  return valid ? '' : (message || `Isi bilangan bulat ${min} sampai ${max}`);
};

export const normalizeName = (v) =>
  str(v).replace(/\s+/g, ' ').toLowerCase();

export const unique = (getList, message = 'Nilai sudah ada') => (v) => {
  const key = normalizeName(v);
  return key !== '' && getList().some((x) => normalizeName(x) === key)
    ? message
    : '';
};

export const validateField = (schema, name, values) => {
  const rules = schema[name] || [];
  for (const rule of rules) {
    const message = rule(values[name], values);
    if (message) return message;
  }
  return '';
};

export const validateAll = (schema, values) => {
  const errors = {};
  Object.keys(schema).forEach((name) => {
    const message = validateField(schema, name, values);
    if (message) errors[name] = message;
  });
  return errors;
};

export const notFuture = (message = 'Tanggal tidak boleh di masa depan') => (v) => {
  const value = str(v);
  if (value === '') return '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return '';
  const today = new Date().toISOString().slice(0, 10);
  return value > today ? message : '';
};

export const timeAfter = (fieldName, message = 'Jam selesai harus setelah jam mulai') =>
  (v, values) => {
    const end = str(v);
    const start = str(values?.[fieldName]);
    const time = /^\d{2}:\d{2}$/;
    if (!time.test(end) || !time.test(start)) return '';
    const [endHour, endMinute] = end.split(':').map(Number);
    const [startHour, startMinute] = start.split(':').map(Number);
    if (endHour > 23 || endMinute > 59 || startHour > 23 || startMinute > 59) return '';
    return endHour * 60 + endMinute <= startHour * 60 + startMinute
      ? message
      : '';
  };

export const NAMA_POLI_RE = /^[A-Za-z0-9 .&-]+$/;
export const NIK_RE = /^\d{16}$/;
