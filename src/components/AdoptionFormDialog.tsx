import { useEffect, useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
} from '@mui/material';
import { listAdopters } from '../api/adopter';
import { listKitties } from '../api/kitty';
import { localTodayIso } from '../lib/dates';
import { formatCpf } from '../lib/formatters';
import { adoptionSchema } from '../schemas/adoptionSchema';
import type { AdoptionFormData, AdoptionFormInput } from '../schemas/adoptionSchema';
import { kittyStatusLabels } from '../schemas/kittyStatus';
import type { KittyStatus } from '../schemas/kittyStatus';
import type { Adopter } from '../types/adopter';
import type { KittyListItem } from '../types/kitty';

export interface FixedAdoptionKitty {
  id: string;
  name: string;
  status: KittyStatus;
}

interface AdoptionFormDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: AdoptionFormData) => Promise<void>;
  fixedKitty?: FixedAdoptionKitty | null;
  isSubmitting: boolean;
}

function useDebouncedOptions<T>(
  enabled: boolean,
  query: string,
  fetcher: (search?: string) => Promise<T[]>,
) {
  const [options, setOptions] = useState<T[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    const trimmed = query.trim() || undefined;
    const timer = setTimeout(() => {
      setLoading(true);
      fetcher(trimmed)
        .then((items) => {
          if (active) setOptions(items);
        })
        .catch(() => undefined)
        .finally(() => {
          if (active) setLoading(false);
        });
    }, trimmed ? 250 : 0);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [enabled, query, fetcher]);

  return { options, loading };
}

const fetchAdoptableKitties = (search?: string) =>
  listKitties(0, 20, 'name,asc', { search, adoptable: true }).then((res) => res.content);

const fetchAdopters = (search?: string) =>
  listAdopters(0, 20, 'name,asc', search).then((res) => res.content);

function AdoptionFormContent({
  onClose,
  onSubmit,
  fixedKitty,
  isSubmitting,
}: Omit<AdoptionFormDialogProps, 'open'>) {
  const [selectedKitty, setSelectedKitty] = useState<KittyListItem | null>(null);
  const [kittyInput, setKittyInput] = useState('');
  const [selectedAdopter, setSelectedAdopter] = useState<Adopter | null>(null);
  const [adopterInput, setAdopterInput] = useState('');

  const { options: kittyOptions, loading: kittyLoading } = useDebouncedOptions(
    !fixedKitty,
    kittyInput,
    fetchAdoptableKitties,
  );
  const { options: adopterOptions, loading: adopterLoading } = useDebouncedOptions(
    true,
    adopterInput,
    fetchAdopters,
  );

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<AdoptionFormInput, unknown, AdoptionFormData>({
    resolver: zodResolver(adoptionSchema),
    defaultValues: {
      kittyId: fixedKitty?.id ?? '',
      adopterId: '',
      adoptionDate: localTodayIso(),
    },
  });

  const activeStatus = (fixedKitty?.status ?? selectedKitty?.status) as KittyStatus | undefined;

  return (
    <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
      <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {activeStatus && activeStatus !== 'FOR_ADOPTION' && (
          <Alert severity="info">
            Este gatinho está com status &quot;{kittyStatusLabels[activeStatus] ?? activeStatus}&quot;. Ao confirmar, o status passará para &quot;Adotado&quot;.
          </Alert>
        )}

        {fixedKitty ? (
          <TextField label="Gatinho" value={fixedKitty.name} fullWidth disabled />
        ) : (
          <Controller
            name="kittyId"
            control={control}
            render={({ field }) => (
              <Autocomplete
                options={kittyOptions}
                loading={kittyLoading}
                value={selectedKitty}
                inputValue={kittyInput}
                filterOptions={(x) => x}
                isOptionEqualToValue={(option, value) => option.id === value.id}
                getOptionLabel={(option) =>
                  `${option.name} (${kittyStatusLabels[option.status as KittyStatus] ?? option.status})`
                }
                onInputChange={(_, value) => setKittyInput(value)}
                onChange={(_, value) => {
                  setSelectedKitty(value);
                  field.onChange(value?.id ?? '');
                }}
                noOptionsText="Nenhum gatinho disponível"
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Gatinho"
                    error={!!errors.kittyId}
                    helperText={errors.kittyId?.message}
                    slotProps={{
                      ...params.slotProps,
                      input: {
                        ...params.slotProps?.input,
                        endAdornment: (
                          <>
                            {kittyLoading ? <CircularProgress size={18} /> : null}
                            {params.slotProps?.input?.endAdornment}
                          </>
                        ),
                      },
                    }}
                  />
                )}
              />
            )}
          />
        )}

        <Controller
          name="adopterId"
          control={control}
          render={({ field }) => (
            <Autocomplete
              options={adopterOptions}
              loading={adopterLoading}
              value={selectedAdopter}
              inputValue={adopterInput}
              filterOptions={(x) => x}
              isOptionEqualToValue={(option, value) => option.id === value.id}
              getOptionLabel={(option) => `${option.name} (${formatCpf(option.cpf)})`}
              onInputChange={(_, value) => setAdopterInput(value)}
              onChange={(_, value) => {
                setSelectedAdopter(value);
                field.onChange(value?.id ?? '');
              }}
              noOptionsText="Nenhum adotante encontrado"
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Adotante"
                  error={!!errors.adopterId}
                  helperText={errors.adopterId?.message}
                  slotProps={{
                    ...params.slotProps,
                    input: {
                      ...params.slotProps?.input,
                      endAdornment: (
                        <>
                          {adopterLoading ? <CircularProgress size={18} /> : null}
                          {params.slotProps?.input?.endAdornment}
                        </>
                      ),
                    },
                  }}
                />
              )}
            />
          )}
        />

        <TextField
          label="Data da adoção"
          type="date"
          fullWidth
          slotProps={{ inputLabel: { shrink: true } }}
          {...register('adoptionDate')}
          error={!!errors.adoptionDate}
          helperText={errors.adoptionDate?.message}
        />
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose} disabled={isSubmitting}>Cancelar</Button>
        <Button type="submit" variant="contained" disabled={isSubmitting}>
          {isSubmitting ? 'Salvando...' : 'Confirmar adoção'}
        </Button>
      </DialogActions>
    </Box>
  );
}

export function AdoptionFormDialog({ open, onClose, ...rest }: AdoptionFormDialogProps) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>Registrar adoção</DialogTitle>
      {open && <AdoptionFormContent onClose={onClose} {...rest} />}
    </Dialog>
  );
}
