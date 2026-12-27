import { useState } from 'react';

export const FRIENDLY_LINKS = [
  ['/friendly-comps/results', 'Results'],
  ['/friendly-comps/create', 'Create fixtures'],
] as const;

/** A form value remembered between visits. */
export function useStoredState(key: string): [string, (value: string) => void] {
  const [value, setValue] = useState(() => localStorage.getItem(key) ?? '');
  return [
    value,
    (next) => {
      setValue(next);
      localStorage.setItem(key, next);
    },
  ];
}
