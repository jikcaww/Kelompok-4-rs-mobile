import React, { useEffect, useState } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, StyleSheet, ActivityIndicator,
} from 'react-native';
import { showAlert } from '../utils/dialog';
import { required } from '../utils/validators';
import useForm from '../hooks/useForm';
import { ChoiceField, FormField } from './FormField';

const normalizeOption = (option) =>
  option !== null && typeof option === 'object'
    ? { value: String(option.value ?? ''), label: String(option.label ?? option.value ?? '') }
    : { value: String(option), label: String(option) };

export default function makeFormScreen({ api, fields }) {
  return function FormScreen({ route, navigation }) {
    const item = route.params?.item;           // ada = mode ubah
    const defaults = route.params?.defaults || {};
    const isEdit = !!item;

    const initialValues = {};
    const schema = {};
    fields.forEach((field) => {
      initialValues[field.name] = String(item?.[field.name] ?? defaults[field.name] ?? field.default ?? '');
      if (field.type === 'hidden') return;

      const requiredField = field.required && (!field.requiredOnCreate || !isEdit);
      const validators = (field.validate || []).map((rule) =>
        (value, values) => {
          const normalizedValue = String(value ?? '').trim();
          if (!requiredField && normalizedValue === '') return '';
          return rule(normalizedValue, values);
        });
      schema[field.name] = [
        ...(requiredField ? [required(field.label)] : []),
        ...validators,
      ];
    });

    const {
      values,
      getFieldProps,
      handleSubmit,
      submitting,
    } = useForm({
      initialValues,
      schema,
      onSubmit: async (submittedValues) => {
        try {
          const body = {};
          fields.forEach((field) => {
            body[field.name] = String(submittedValues[field.name] ?? '').trim();
          });
          const res = isEdit
            ? await api.update(item.id, body)
            : await api.create(body);
          showAlert('Berhasil', res.message, () => navigation.goBack());
        } catch (e) {
          showAlert('Gagal menyimpan', e.message);
        }
      },
    });

    const [options, setOptions] = useState({});

    // Muat pilihan untuk field select yang datanya berasal dari API
    useEffect(() => {
      fields.forEach((f) => {
        if (!f.loadOptions) return;
        try {
          Promise.resolve(f.loadOptions()).then((loadedOptions) => {
            setOptions((current) => ({ ...current, [f.name]: loadedOptions }));
          }).catch((e) => {
            showAlert('Gagal memuat pilihan', e.message);
          });
        } catch (e) {
          showAlert('Gagal memuat pilihan', e.message);
        }
      });
    }, []);

    const renderField = (f) => {
      if (f.type === 'hidden') return null;
      const rawOpts = options[f.name] || f.options || [];
      const opts = (Array.isArray(rawOpts) ? rawOpts : []).map(normalizeOption);
      const fieldProps = getFieldProps(f.name);
      const label = `${f.label}${f.required && (!f.requiredOnCreate || !isEdit) ? ' *' : ''}`;
      return (
        <View key={f.name}>
          {f.type === 'select' ? (
            <ChoiceField
              {...fieldProps}
              label={label}
              options={opts}
              onChange={fieldProps.onChangeText}
            />
          ) : (
            <FormField
              {...fieldProps}
              label={label}
              accessibilityLabel={f.accessibilityLabel || f.label}
              placeholder={f.type === 'date' ? 'YYYY-MM-DD' : f.placeholder}
              keyboardType={
                f.keyboardType
                  || (f.type === 'number' ? 'numeric' : f.type === 'email' ? 'email-address' : 'default')
              }
              secureTextEntry={f.secureTextEntry === undefined ? f.type === 'password' : f.secureTextEntry}
              autoCapitalize={f.type === 'email' || f.type === 'password' ? 'none' : 'sentences'}
              multiline={f.multiline === undefined ? f.type === 'multiline' : f.multiline}
              maxLength={f.maxLength}
              style={f.type === 'multiline' && s.multiline}
            />
          )}
        </View>
      );
    };

    return (
      <ScrollView style={s.container} keyboardShouldPersistTaps="handled">
        {fields.map(renderField)}
        <TouchableOpacity style={s.btn} onPress={handleSubmit} disabled={submitting}>
          {submitting ? <ActivityIndicator color="#fff" />
                  : <Text style={s.btnText}>{isEdit ? 'Perbarui' : 'Simpan'}</Text>}
        </TouchableOpacity>
        <View style={{ height: 40 }} />
      </ScrollView>
    );
  };
}

const s = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#fff' },
  multiline: { minHeight: 80, textAlignVertical: 'top' },
  btn: { backgroundColor: '#2563eb', padding: 14, borderRadius: 8, marginTop: 24, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
});
