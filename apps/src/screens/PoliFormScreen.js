import React, {
  useCallback, useEffect, useMemo, useState,
} from 'react';
import {
  ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity,
} from 'react-native';
import useForm from '../hooks/useForm';
import { FormField } from '../components/FormField';
import {
  maxLength, minLength, NAMA_POLI_RE, pattern, required, unique,
} from '../utils/validators';
import { createPoli, getPoli, updatePoli } from '../services/poliService';
import { showAlert } from '../utils/dialog';

const normalizePoliName = (value) =>
  String(value ?? '').trim().replace(/\s+/g, ' ');

const validateNormalizedName = (validator) => (value, values) =>
  validator(normalizePoliName(value), values);

const getErrorMessage = (error) =>
  error?.message || 'Terjadi kesalahan pada server.';

export default function PoliFormScreen({ route, navigation }) {
  const item = route.params?.item;
  const isEdit = Boolean(item);
  const [poliList, setPoliList] = useState([]);
  const [loadingPoli, setLoadingPoli] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const fetchPoli = useCallback(async () => {
    const loadedPoli = await getPoli();
    if (!Array.isArray(loadedPoli)) {
      throw new Error('Daftar Poli dari server tidak valid.');
    }
    return loadedPoli;
  }, []);

  useEffect(() => {
    let active = true;
    fetchPoli()
      .then((loadedPoli) => {
        if (active) setPoliList(loadedPoli);
      })
      .catch((error) => {
        if (!active) return;
        const message = getErrorMessage(error);
        setLoadError(message);
        showAlert('Gagal memuat Poli', message);
      })
      .finally(() => {
        if (active) setLoadingPoli(false);
      });

    return () => {
      active = false;
    };
  }, [fetchPoli, reloadKey]);

  const retryLoadingPoli = () => {
    setLoadError('');
    setLoadingPoli(true);
    setReloadKey((current) => current + 1);
  };

  const poliReady = !loadingPoli && !loadError;
  const schema = useMemo(() => {
    const existingNames = poliList
      .filter((poli) => !item || String(poli.id) !== String(item.id))
      .map((poli) => poli.nama_poli);

    return {
      nama_poli: [
        validateNormalizedName(required('Nama Poli')),
        validateNormalizedName(minLength(3, 'Nama Poli minimal 3 karakter')),
        validateNormalizedName(maxLength(50, 'Nama Poli maksimal 50 karakter')),
        validateNormalizedName(pattern(
          NAMA_POLI_RE,
          'Nama Poli mengandung karakter yang tidak diperbolehkan',
        )),
        validateNormalizedName(unique(
          () => existingNames,
          'Nama Poli sudah digunakan',
        )),
      ],
      lokasi: [maxLength(150, 'Lokasi maksimal 150 karakter')],
    };
  }, [item, poliList]);

  const {
    getFieldProps,
    handleSubmit,
    submitting,
  } = useForm({
    initialValues: {
      nama_poli: String(item?.nama_poli ?? ''),
      lokasi: String(item?.lokasi ?? ''),
    },
    schema,
    onSubmit: async (values, { setFieldError }) => {
      if (!poliReady) {
        showAlert(
          'Daftar Poli belum siap',
          loadError || 'Muat daftar Poli sebelum menyimpan.',
        );
        return;
      }

      const namaPoli = normalizePoliName(values.nama_poli);
      const lokasi = String(values.lokasi ?? '').trim();

      try {
        const response = isEdit
          ? await updatePoli(item.id, namaPoli, lokasi)
          : await createPoli(namaPoli, lokasi);
        showAlert('Berhasil', response.message, () => navigation.goBack());
      } catch (error) {
        if (error?.status === 409 && error?.field === 'nama_poli') {
          setFieldError('nama_poli', getErrorMessage(error));
          return;
        }
        showAlert('Gagal menyimpan', getErrorMessage(error));
      }
    },
  });

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled">
      <FormField
        label="Nama Poli *"
        placeholder="Contoh: Poli Gigi"
        autoCapitalize="words"
        {...getFieldProps('nama_poli')}
      />

      <FormField
        label="Lokasi"
        placeholder="Contoh: Gedung A Lantai 1"
        {...getFieldProps('lokasi')}
      />

      {loadError ? (
        <>
          <Text accessibilityRole="alert" style={styles.loadError}>
            Daftar Poli tidak dapat dimuat. Simpan dinonaktifkan agar pemeriksaan nama unik tetap akurat.
          </Text>
          <TouchableOpacity
            accessibilityRole="button"
            style={styles.retryButton}
            onPress={retryLoadingPoli}
            disabled={loadingPoli}>
            <Text style={styles.retryText}>Muat ulang daftar Poli</Text>
          </TouchableOpacity>
        </>
      ) : null}

      <TouchableOpacity
        accessibilityRole="button"
        style={[styles.button, (!poliReady || submitting) && styles.buttonDisabled]}
        onPress={handleSubmit}
        disabled={!poliReady || submitting}>
        {loadingPoli || submitting ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>
            {loadError ? 'Daftar Poli belum siap' : isEdit ? 'Perbarui' : 'Simpan'}
          </Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  content: { padding: 16, paddingBottom: 40 },
  loadError: { color: '#b91c1c', marginTop: 12 },
  retryButton: {
    alignSelf: 'flex-start',
    paddingVertical: 10,
    marginTop: 4,
  },
  retryText: { color: '#2563eb', fontWeight: '600' },
  button: {
    backgroundColor: '#2563eb',
    padding: 14,
    borderRadius: 8,
    marginTop: 24,
    alignItems: 'center',
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
});
