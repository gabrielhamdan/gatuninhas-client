import { useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
} from '@mui/material';
import { localTodayIso } from '../lib/dates';
import { createReturnAdoptionSchema } from '../schemas/adoptionSchema';
import type { ReturnAdoptionFormData, ReturnAdoptionFormInput } from '../schemas/adoptionSchema';
import type { Adoption } from '../types/adoption';

interface ReturnAdoptionDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: ReturnAdoptionFormData) => Promise<void>;
  adoption: Adoption | null;
  isSubmitting: boolean;
}

function ReturnAdoptionContent({
  onClose,
  onSubmit,
  adoption,
  isSubmitting,
}: Omit<ReturnAdoptionDialogProps, 'open'> & { adoption: Adoption }) {
  const schema = useMemo(() => createReturnAdoptionSchema(adoption.adoptionDate), [adoption.adoptionDate]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ReturnAdoptionFormInput, unknown, ReturnAdoptionFormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      returnDate: localTodayIso(),
      returnReason: '',
    },
  });

  return (
    <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
      <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Alert severity="warning">
          Ao registrar a devolução, <strong>{adoption.kittyName}</strong> voltará automaticamente para o status &quot;Quarentena&quot;.
        </Alert>

        <TextField
          label="Data da devolução"
          type="date"
          fullWidth
          slotProps={{ inputLabel: { shrink: true } }}
          {...register('returnDate')}
          error={!!errors.returnDate}
          helperText={errors.returnDate?.message}
        />

        <TextField
          label="Motivo da devolução"
          fullWidth
          multiline
          rows={3}
          {...register('returnReason')}
          error={!!errors.returnReason}
          helperText={errors.returnReason?.message}
        />
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose} disabled={isSubmitting}>Cancelar</Button>
        <Button type="submit" color="warning" variant="contained" disabled={isSubmitting}>
          {isSubmitting ? 'Salvando...' : 'Confirmar devolução'}
        </Button>
      </DialogActions>
    </Box>
  );
}

export function ReturnAdoptionDialog({ open, onClose, adoption, ...rest }: ReturnAdoptionDialogProps) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>Registrar devolução</DialogTitle>
      {open && adoption && <ReturnAdoptionContent onClose={onClose} adoption={adoption} {...rest} />}
    </Dialog>
  );
}
