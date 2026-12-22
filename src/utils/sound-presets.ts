export const soundPresets = [
  { id: 'piano', label: 'Kawai Grand' },
  { id: 'classic_piano', label: 'Piano' },
  { id: 'nature', label: 'Nature' },
  { id: 'mechanical', label: 'Mechanical' },
] as const;

export type SoundTheme = typeof soundPresets[number]['id'];
