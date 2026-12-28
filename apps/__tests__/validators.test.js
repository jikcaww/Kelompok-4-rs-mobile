import {
  NAMA_POLI_RE,
  NIK_RE,
  exactDigits,
  inRange,
  minLength,
  maxLength,
  normalizeName,
  notFuture,
  oneOf,
  pattern,
  required,
  timeAfter,
  unique,
  validateAll,
  validateField,
} from '../src/utils/validators';

describe('aturan dasar', () => {
  test('required menolak kosong dan spasi saja', () => {
    expect(required()('')).toBe('Wajib diisi');
    expect(required()('   ')).toBe('Wajib diisi');
    expect(required()(undefined)).toBe('Wajib diisi');
    expect(required('Nama')('')).toBe('Nama wajib diisi');
    expect(required()('a')).toBe('');
  });

  test('minLength dan maxLength memangkas spasi tepi', () => {
    expect(minLength(3)('ab ')).toBe('Minimal 3 karakter');
    expect(minLength(3)('abc')).toBe('');
    expect(minLength(3)('')).toBe('');
    expect(maxLength(5)('abcdef')).toBe('Maksimal 5 karakter');
    expect(maxLength(5)('abcde')).toBe('');
  });

  test('pattern mengabaikan kosong dan memakai regex', () => {
    expect(pattern(NIK_RE, 'x')('')).toBe('');
    expect(pattern(NIK_RE, 'x')('1234')).toBe('x');
    expect(pattern(NIK_RE, 'x')('3571012345678901')).toBe('');
    expect(pattern(NIK_RE, 'x')('357101234567890a')).toBe('x');
  });

  test('NAMA_POLI_RE menerima karakter yang diizinkan', () => {
    expect(NAMA_POLI_RE.test('Poli Gigi & Mulut')).toBe(true);
    expect(NAMA_POLI_RE.test('Poli THT-KL')).toBe(true);
    expect(NAMA_POLI_RE.test('Poli <script>')).toBe(false);
  });

  test('NIK_RE menerima tepat 16 digit', () => {
    expect(NIK_RE.test('3571012345678901')).toBe(true);
    expect(NIK_RE.test('357101234567890a')).toBe(false);
    expect(NIK_RE.test('357101234567890')).toBe(false);
  });

  test('exactDigits tetap valid untuk pemanggil lama', () => {
    expect(exactDigits('NIK', 16)('3571012345678901')).toBe('');
    expect(exactDigits('NIK', 16)('123')).not.toBe('');
  });

  test('oneOf menolak nilai di luar pilihan', () => {
    expect(oneOf(['A', 'B'])('C')).not.toBe('');
    expect(oneOf(['A', 'B'])('A')).toBe('');
    expect(oneOf(['A', 'B'])('')).toBe('');
  });

  test('inRange hanya menerima bilangan bulat dalam rentang', () => {
    const rule = inRange(1, 100);
    expect(rule('1')).toBe('');
    expect(rule('100')).toBe('');
    expect(rule('0')).not.toBe('');
    expect(rule('101')).not.toBe('');
    expect(rule('12.5')).not.toBe('');
    expect(rule('1e1')).not.toBe('');
    expect(rule('abc')).not.toBe('');
    expect(rule('')).toBe('');
  });
});

describe('validator nama dan lintas kolom', () => {
  test('unique tidak membedakan kapital, spasi ganda, dan spasi tepi', () => {
    const rule = unique(() => ['Poli Umum', 'Poli Gigi'], 'ada');
    expect(rule('poli   umum ')).toBe('ada');
    expect(rule('POLI GIGI')).toBe('ada');
    expect(rule('Poli Anak')).toBe('');
    expect(rule('')).toBe('');
  });

  test('normalizeName menghasilkan teks yang seragam', () => {
    expect(normalizeName('  A   b ')).toBe('a b');
  });

  test('validateField mengembalikan galat pertama', () => {
    const schema = {
      nama: [required('Nama'), minLength(3), maxLength(10)],
    };
    expect(validateField(schema, 'nama', { nama: '' })).toBe('Nama wajib diisi');
    expect(validateField(schema, 'nama', { nama: 'ab' })).toBe('Minimal 3 karakter');
    expect(validateField(schema, 'nama', { nama: 'abc' })).toBe('');
  });

  test('validateAll mengembalikan hanya kolom bergalat', () => {
    const schema = {
      nama: [required('Nama')],
      kuota: [required('Kuota'), inRange(1, 100)],
    };
    expect(validateAll(schema, { nama: '', kuota: '101' })).toEqual({
      nama: 'Nama wajib diisi',
      kuota: 'Isi bilangan bulat 1 sampai 100',
    });
  });

  test('notFuture menerima hari ini dan menolak hari berikutnya', () => {
    const today = new Date().toISOString().slice(0, 10);
    const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    expect(notFuture()('')).toBe('');
    expect(notFuture()(today)).toBe('');
    expect(notFuture()(tomorrow)).not.toBe('');
  });

  test('timeAfter menolak jam selesai sama atau lebih awal', () => {
    const rule = timeAfter('jam_mulai');
    expect(rule('12:00', { jam_mulai: '08:00' })).toBe('');
    expect(rule('08:00', { jam_mulai: '08:00' })).not.toBe('');
    expect(rule('07:30', { jam_mulai: '08:00' })).not.toBe('');
    expect(rule('08:00', { jam_mulai: '08:00' })).not.toBe('');
  });
});
