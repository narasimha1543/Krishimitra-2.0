/**
 * Translatable message produced by the rule-based engines.
 *
 * Engines never return prose — they return a catalogue key plus optional
 * positional arguments. The UI renders it with `m()` from `@/lib/i18n`, so
 * generated advice follows the language switcher like every other string.
 */
export interface Msg {
  key: string;
  args?: (string | number)[];
}

export function msg(key: string, ...args: (string | number)[]): Msg {
  return args.length > 0 ? { key, args } : { key };
}
