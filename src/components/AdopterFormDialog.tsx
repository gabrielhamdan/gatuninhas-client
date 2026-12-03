import { useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Box,
} from '@mui/material';
import { adopterSchema } from '../schemas/adopterSchema';
import type { AdopterFormInput, AdopterFormData } from '../schemas/adopterSchema';
import type { Adopter } from '../types/adopter';
import { formatCpf, formatPhone } from '../lib/formatters';

interface AdopterFormDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: AdopterFormData) => Promise<void>;
  adopter?: Adopter | null;
  isSubmitting: boolean;
}

const emptyDefaults: AdopterFormInput = {
  name: '',
  birthDate: '',
  phone: '',
  address: '',
  instagram: '',
  cpf: '',
  email: '',
  profession: '',
};

export function AdopterFormDialog({ open, onClose, onSubmit, adopter, isSubmitting }: AdopterFormDialogProps) {
  const isEditing = !!adopter;

  const { register, handleSubmit, control, reset, formState: { errors } } =
    useForm<AdopterFormInput, unknown, AdopterFormData>({
      resolver: zodResolver(adopterSchema),
      defaultValues: emptyDefaults,
    });

  useEffect(() => {
    if (!open) return;
    reset(
      adopter
        ? {
            name: adopter.name,
            birthDate: adopter.birthDate ?? '',
            phone: formatPhone(adopter.phone),
            address: adopter.address,
            instagram: adopter.instagram ?? '',
            cpf: formatCpf(adopter.cpf),
            email: adopter.email,
            profession: adopter.profession ?? '',
          }
        : emptyDefaults,
    );
  }, [open, adopter, reset]);

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{isEditing ? 'Editar adotante' : 'Cadastrar adotante'}</DialogTitle>
      <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <TextField
            label="Nome"
            fullWidth
            {...register('name')}
            error={!!errors.name}
            helperText={errors.name?.message}
          />

          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
            <Controller
              name="cpf"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  label="CPF"
                  fullWidth
                  onChange={(e) => field.onChange(formatCpf(e.target.value))}
                  error={!!errors.cpf}
                  helperText={errors.cpf?.message}
                />
              )}
            />

            <Controller
              name="phone"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Telefone"
                  fullWidth
                  onChange={(e) => field.onChange(formatPhone(e.target.value))}
                  error={!!errors.phone}
                  helperText={errors.phone?.message}
                />
              )}
            />
          </Box>

          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
            <TextField
              label="E-mail"
              type="email"
              fullWidth
              {...register('email')}
              error={!!errors.email}
              helperText={errors.email?.message}
            />

            <TextField
              label="Data de nascimento"
              type="date"
              fullWidth
              slotProps={{ inputLabel: { shrink: true } }}
              {...register('birthDate')}
              error={!!errors.birthDate}
              helperText={errors.birthDate?.message}
            />
          </Box>

          <TextField
            label="Endereço"
            fullWidth
            multiline
            rows={2}
            {...register('address')}
            error={!!errors.address}
            helperText={errors.address?.message}
          />

          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
            <TextField
              label="Profissão"
              fullWidth
              {...register('profession')}
              error={!!errors.profession}
              helperText={errors.profession?.message}
            />

            <TextField
              label="Instagram"
              fullWidth
              {...register('instagram')}
              error={!!errors.instagram}
              helperText={errors.instagram?.message}
            />
          </Box>
        </DialogContent>

        <DialogActions>
          <Button onClick={onClose} disabled={isSubmitting}>Cancelar</Button>
          <Button type="submit" variant="contained" disabled={isSubmitting}>
            {isSubmitting ? 'Salvando...' : 'Salvar'}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
