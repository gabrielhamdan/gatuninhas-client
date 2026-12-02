export const kittyStatusLabels = {
  QUARANTINE: 'Quarentena',
  UNDER_TREATMENT: 'Em tratamento',
  FOR_ADOPTION: 'Para adoção',
  ADOPTED: 'Adotado',
  MISSING: 'Desaparecido',
  DECEASED: 'Falecido',
} as const;

export type KittyStatus = keyof typeof kittyStatusLabels;

export const kittyStatusColors: Record<KittyStatus, 'default' | 'success' | 'info' | 'warning' | 'error'> = {
  QUARANTINE: 'warning',
  UNDER_TREATMENT: 'info',
  FOR_ADOPTION: 'success',
  ADOPTED: 'default',
  MISSING: 'error',
  DECEASED: 'default',
};