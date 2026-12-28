import React from 'react';
import {
  Pressable, StyleSheet, Text, TextInput, View,
} from 'react-native';

export function FormField({
  label,
  error,
  accessibilityLabel,
  style,
  ...textInputProps
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...textInputProps}
        accessibilityLabel={accessibilityLabel || label}
        style={[styles.input, error && styles.inputError, style]}
      />
      {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
    </View>
  );
}

export function ChoiceField({
  label,
  value,
  options = [],
  onChange,
  onBlur,
  error,
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.choiceRow}>
        {options.length === 0 && <Text style={styles.hint}>Pilihan kosong / sedang dimuat...</Text>}
        {options.map((option) => {
          const selected = String(value) === String(option.value);
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityLabel={`${label}: ${option.label}`}
              accessibilityState={{ selected }}
              style={[styles.choice, selected && styles.choiceSelected]}
              onPress={() => {
                onChange(String(option.value));
                onBlur();
              }}>
              <Text style={selected ? styles.choiceTextSelected : styles.choiceText}>
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { marginTop: 14 },
  label: { fontWeight: '600', marginBottom: 6 },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 10,
  },
  inputError: { borderColor: '#ef4444' },
  error: { color: '#ef4444', marginTop: 4 },
  hint: { color: '#6b7280', minHeight: 48, textAlignVertical: 'center' },
  choiceRow: { flexDirection: 'row', flexWrap: 'wrap' },
  choice: {
    minHeight: 48,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 24,
    paddingHorizontal: 12,
    marginRight: 6,
    marginBottom: 6,
  },
  choiceSelected: { backgroundColor: '#2563eb', borderColor: '#2563eb' },
  choiceText: { color: '#111827' },
  choiceTextSelected: { color: '#fff', fontWeight: '600' },
});
