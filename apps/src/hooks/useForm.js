import { useCallback, useRef, useState } from 'react';
import { validateAll, validateField } from '../utils/validators';

export default function useForm({ initialValues, schema, onSubmit }) {
  const [values, setValues] = useState(() => ({ ...initialValues }));
  const valuesRef = useRef(values);
  const [errors, setErrors] = useState({});
  const errorsRef = useRef(errors);
  const [touched, setTouched] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const updateErrors = useCallback((nextErrors) => {
    errorsRef.current = nextErrors;
    setErrors(nextErrors);
  }, []);

  const setValue = useCallback((name, value) => {
    const nextValues = { ...valuesRef.current, [name]: value };
    valuesRef.current = nextValues;
    setValues(nextValues);

    if (errorsRef.current[name]) {
      const message = validateField(schema, name, nextValues);
      const nextErrors = { ...errorsRef.current };
      if (message) nextErrors[name] = message;
      else delete nextErrors[name];
      updateErrors(nextErrors);
    }
  }, [schema, updateErrors]);

  const touchField = useCallback((name) => {
    setTouched((current) => ({ ...current, [name]: true }));

    const message = validateField(schema, name, valuesRef.current);
    const nextErrors = { ...errorsRef.current };
    if (message) nextErrors[name] = message;
    else delete nextErrors[name];
    updateErrors(nextErrors);
  }, [schema, updateErrors]);

  const setFieldError = useCallback((name, message) => {
    setTouched((current) => ({ ...current, [name]: true }));
    updateErrors({ ...errorsRef.current, [name]: message });
  }, [updateErrors]);

  const handleSubmit = useCallback(async () => {
    if (submittingRef.current) return false;

    submittingRef.current = true;
    setSubmitting(true);
    try {
      const nextErrors = validateAll(schema, valuesRef.current);
      updateErrors(nextErrors);
      setTouched((current) => ({
        ...current,
        ...Object.keys(schema).reduce((all, name) => ({ ...all, [name]: true }), {}),
      }));

      if (Object.keys(nextErrors).length > 0) return false;

      await onSubmit(valuesRef.current, { setFieldError });
      return true;
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }, [onSubmit, schema, setFieldError, updateErrors]);

  const getFieldProps = useCallback((name) => ({
    value: values[name] ?? '',
    onChangeText: (value) => setValue(name, value),
    onBlur: () => touchField(name),
    error: touched[name] ? errors[name] : undefined,
  }), [errors, setValue, touchField, touched, values]);

  return {
    values,
    errors,
    touched,
    submitting,
    setValue,
    touchField,
    setFieldError,
    handleSubmit,
    getFieldProps,
  };
}
