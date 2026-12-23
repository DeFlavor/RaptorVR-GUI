import { useLocalization } from '@fluent/react';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Control, UseFormSetValue, useController } from 'react-hook-form';
import type { WifiScan } from 'electron/preload/interface';
import type { WifiFormData } from '@/hooks/wifi-form';
import { Typography } from './commons/Typography';
import './WifiNetworks.scss';

// Keep the native select's keyboard navigation, screen reader support and
// platform menu sizing. Scan only when the picker mounts or on explicit retry.
export function WifiNetworks({
  control,
  setValue,
}: {
  control: Control<WifiFormData>;
  setValue: UseFormSetValue<WifiFormData>;
}) {
  const { l10n } = useLocalization();
  const id = useId();
  const [result, setResult] = useState<
    WifiScan | { state: 'loading' | 'desktop' }
  >({ state: 'loading' });
  const names = result.state === 'ready' ? result.names : [];
  const current = useRef<string[]>([]);
  const { field } = useController({
    control,
    name: 'ssid',
    rules: {
      required: true,
      validate: (name) => current.current.includes(name),
    },
  });
  const selected = useRef(field.value);
  selected.current = field.value;
  const choose = useCallback(
    (name: string) => {
      if (name !== selected.current) {
        setValue('password', '', { shouldDirty: true, shouldValidate: true });
      }
      setValue('ssid', name, { shouldDirty: true, shouldValidate: true });
    },
    [setValue]
  );
  const request = useRef(0);
  const refresh = useCallback(async () => {
    const sequence = ++request.current;
    const saved = selected.current;
    current.current = [];
    setResult({ state: 'loading' });
    setValue('ssid', saved || '', { shouldValidate: true });
    if (!window.electronAPI?.scanWifi) {
      setResult({ state: 'desktop' });
      return;
    }
    const next: WifiScan = await window.electronAPI
      .scanWifi()
      .catch(() => ({ state: 'unavailable' as const }));
    if (sequence !== request.current) return;
    current.current = next.state === 'ready' ? next.names : [];
    setResult(next);
    choose(current.current.includes(selected.current) ? selected.current : '');
  }, [choose, setValue]);
  useEffect(() => {
    void refresh();
    return () => {
      request.current++;
    };
  }, [refresh]);
  const loading = result.state === 'loading';
  const retry = l10n.getString('wifi-picker-retry');
  const hint =
    result.state === 'ready' ? (names.length ? '' : 'empty') : result.state;
  return (
    <div className="flex flex-col gap-1 w-full min-w-0 sentry-mask">
      <label htmlFor={id}>
        <Typography id="wifi-picker-label" />
      </label>
      <div className="flex gap-2 min-w-0 items-center">
        <select
          {...field}
          id={id}
          dir="auto"
          aria-describedby={id + '-status'}
          className="raptor-wifi-list flex-1 min-w-0 min-h-[42px] bg-background-50 border-background-50 rounded-md focus:border-accent-background-40 text-standard text-background-10"
          value={names.includes(field.value) ? field.value : ''}
          onChange={(e) => choose(e.currentTarget.value)}
          disabled={!names.length}
          required
        >
          <option value="" disabled>
            {l10n.getString(
              loading ? 'wifi-picker-loading' : 'wifi-picker-select'
            )}
          </option>
          {names.map((name) => (
            <option key={name} value={name} dir="auto">
              {name}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="raptor-wifi-refresh shrink-0 rounded-md grid place-items-center bg-background-50 text-background-10"
          aria-label={retry}
          title={retry}
          disabled={loading || result.state === 'desktop'}
          aria-busy={loading}
          onClick={() => void refresh()}
        >
          <svg
            aria-hidden="true"
            width="19"
            height="19"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M20 6v5h-5M20 11a8 8 0 1 0-1.8 6.1" />
          </svg>
        </button>
      </div>
      <span
        id={id + '-status'}
        role="status"
        className="text-background-10 text-sm"
      >
        {hint && !loading ? l10n.getString(`wifi-picker-${hint}`) : ''}
      </span>
    </div>
  );
}
