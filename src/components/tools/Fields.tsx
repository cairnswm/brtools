import type { FormEvent, ReactNode } from 'react';

export const INPUT = 'border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500';

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex flex-col flex-1 min-w-[8rem] gap-1 text-sm font-medium text-gray-700">
      {label}
      {children}
    </label>
  );
}

interface NumberFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  placeholder?: string;
}

export function NumberField({ label, value, onChange, required = true, placeholder }: NumberFieldProps) {
  return (
    <Field label={label}>
      <input
        className={`${INPUT} w-full`}
        inputMode="numeric"
        pattern="\d+"
        value={value}
        required={required}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value.trim())}
      />
    </Field>
  );
}

interface SelectFieldProps<T extends string> {
  label: string;
  value: T;
  options: readonly (readonly [T, string])[];
  onChange: (value: T) => void;
}

export function SelectField<T extends string>({ label, value, options, onChange }: SelectFieldProps<T>) {
  return (
    <Field label={label}>
      <select className={INPUT} value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map(([option, text]) => (
          <option key={option} value={option}>{text}</option>
        ))}
      </select>
    </Field>
  );
}

interface QueryFormProps {
  onSubmit: () => void;
  loading: boolean;
  submitLabel?: string;
  children: ReactNode;
}

export function QueryForm({ onSubmit, loading, submitLabel = 'Show', children }: QueryFormProps) {
  return (
    <form
      className="bg-white rounded-lg shadow-md p-4 mb-6 flex flex-wrap items-end gap-4"
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        if (!loading) onSubmit();
      }}
    >
      {children}
      <button
        type="submit"
        disabled={loading}
        className="px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 font-semibold text-sm"
      >
        {loading ? 'Loading…' : submitLabel}
      </button>
    </form>
  );
}

export function TaskStatus({ loading, error }: { loading: boolean; error: string | null }) {
  return (
    <>
      {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg mb-6">{error}</div>}
      {loading && (
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mx-auto" />
        </div>
      )}
    </>
  );
}
