import React from 'react';
import { act, create } from 'react-test-renderer';
import useForm from '../src/hooks/useForm';
import { minLength, required } from '../src/utils/validators';

let renderer;

const mountForm = (options) => {
  let currentForm;
  function Harness() {
    currentForm = useForm(options);
    return null;
  }

  act(() => {
    renderer = create(React.createElement(Harness));
  });
  return () => currentForm;
};

afterEach(() => {
  if (renderer) {
    act(() => renderer.unmount());
    renderer = null;
  }
});

describe('useForm', () => {
  const schema = { nama: [required('Nama'), minLength(3)] };

  test('does not display errors before a field is touched', () => {
    const getForm = mountForm({ initialValues: { nama: '' }, schema, onSubmit: jest.fn() });

    expect(getForm().getFieldProps('nama').error).toBeUndefined();
    expect(getForm().errors).toEqual({});
  });

  test('displays a field error after blur', () => {
    const getForm = mountForm({ initialValues: { nama: '' }, schema, onSubmit: jest.fn() });

    act(() => getForm().getFieldProps('nama').onBlur());

    expect(getForm().getFieldProps('nama').error).toBe('Nama wajib diisi');
  });

  test('revalidates an error that has already been displayed while typing', () => {
    const getForm = mountForm({ initialValues: { nama: '' }, schema, onSubmit: jest.fn() });
    act(() => getForm().touchField('nama'));

    act(() => getForm().setValue('nama', 'Dina'));

    expect(getForm().getFieldProps('nama').error).toBeUndefined();
  });

  test('does not create a new error while typing into an untouched field', () => {
    const getForm = mountForm({
      initialValues: { nama: 'Sari' },
      schema,
      onSubmit: jest.fn(),
    });

    act(() => getForm().setValue('nama', 'x'));

    expect(getForm().errors).toEqual({});
    expect(getForm().getFieldProps('nama').error).toBeUndefined();
  });

  test('does not submit invalid values', async () => {
    const onSubmit = jest.fn();
    const getForm = mountForm({ initialValues: { nama: '' }, schema, onSubmit });

    let result;
    await act(async () => {
      result = await getForm().handleSubmit();
    });

    expect(result).toBe(false);
    expect(onSubmit).not.toHaveBeenCalled();
    expect(getForm().touched.nama).toBe(true);
    expect(getForm().getFieldProps('nama').error).toBe('Nama wajib diisi');
  });

  test('submits valid values once when submit is invoked twice in parallel', async () => {
    let finishSubmit;
    const onSubmit = jest.fn(() => new Promise((resolve) => {
      finishSubmit = resolve;
    }));
    const getForm = mountForm({ initialValues: { nama: 'Dina' }, schema, onSubmit });

    let firstSubmit;
    let secondSubmit;
    await act(async () => {
      firstSubmit = getForm().handleSubmit();
      secondSubmit = getForm().handleSubmit();
      expect(onSubmit).toHaveBeenCalledTimes(1);
      finishSubmit();
      await Promise.all([firstSubmit, secondSubmit]);
    });

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith(
      { nama: 'Dina' },
      expect.objectContaining({ setFieldError: expect.any(Function) }),
    );
  });

  test('displays a server error on its field', () => {
    const getForm = mountForm({ initialValues: { nama: 'Dina' }, schema, onSubmit: jest.fn() });

    act(() => getForm().setFieldError('nama', 'Nama sudah digunakan'));

    expect(getForm().touched.nama).toBe(true);
    expect(getForm().getFieldProps('nama').error).toBe('Nama sudah digunakan');
  });
});
