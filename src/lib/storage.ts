import { useEffect, useState } from "react";

export function useStored<T>(name: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const saved = localStorage.getItem(name);
      return saved ? (JSON.parse(saved) as T) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(name, JSON.stringify(value));
    } catch {
      /* stockage indisponible : on garde la valeur en mémoire */
    }
  }, [name, value]);
  return [value, setValue] as const;
}
