import { useEffect, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Select } from '@base-ui/react/select';
import { Tooltip } from '@base-ui/react/tooltip';
import { Check, ChevronsUpDown } from 'lucide-react';

export interface Option<T extends string> {
  value: T;
  label: string;
  hint?: string;
}

/** A Base UI select, themed by styles.css (`.select-trigger`, `.popup`). */
export function MapSelect<T extends string>({
  label,
  value,
  options,
  onChange,
  placeholder,
  compact = false,
  className = '',
}: {
  label: string;
  value: T | '';
  options: Option<T>[];
  onChange: (value: T) => void;
  placeholder?: string;
  compact?: boolean;
  className?: string;
}) {
  return (
    <Select.Root
      items={options}
      value={value === '' ? null : value}
      onValueChange={(next) => {
        if (next !== null) onChange(next as T);
      }}
    >
      <Select.Trigger
        className={`select-trigger ${compact ? 'compact' : ''} ${className}`}
        aria-label={label}
        data-select={label}
      >
        <Select.Value placeholder={placeholder} />
        <Select.Icon>
          <ChevronsUpDown aria-hidden="true" strokeWidth={1.5} />
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner sideOffset={4} alignItemWithTrigger={false} className="positioner">
          <Select.Popup className="popup" aria-label={label}>
            <Select.List>
              {options.map((o) => (
                <Select.Item
                  key={o.value}
                  value={o.value}
                  className="popup-item"
                  data-value={o.value}
                >
                  <Select.ItemIndicator>
                    <Check aria-hidden="true" strokeWidth={1.5} />
                  </Select.ItemIndicator>
                  <span style={{ gridColumn: 2 }}>
                    <Select.ItemText>{o.label}</Select.ItemText>
                    {o.hint && <small>{o.hint}</small>}
                  </span>
                </Select.Item>
              ))}
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );
}

/** A tooltip on any trigger element. The first one waits; neighbours open instantly. */
export function Tip({
  label,
  keys,
  children,
}: {
  label: string;
  keys?: string;
  children: ReactElement;
}) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger render={children} />
      <Tooltip.Portal>
        <Tooltip.Positioner sideOffset={8}>
          <Tooltip.Popup className="tooltip">
            {label}
            {keys && <kbd>{keys}</kbd>}
          </Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

export function TipProvider({ children }: { children: ReactNode }) {
  return (
    <Tooltip.Provider delay={500} closeDelay={0}>
      {children}
    </Tooltip.Provider>
  );
}

/** True while the media query matches. */
export function useMedia(query: string): boolean {
  const [matches, setMatches] = useState(() => window.matchMedia?.(query).matches ?? false);
  useEffect(() => {
    const list = window.matchMedia?.(query);
    if (!list) return;
    const change = (): void => setMatches(list.matches);
    change();
    list.addEventListener('change', change);
    return () => list.removeEventListener('change', change);
  }, [query]);
  return matches;
}
