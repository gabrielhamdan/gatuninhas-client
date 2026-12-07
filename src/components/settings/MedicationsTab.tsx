import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Box, Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle,
  IconButton, MenuItem, Paper, TextField, Tooltip, Typography,
} from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import type { GridColDef } from '@mui/x-data-grid';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import {
  createMedication, deleteMedication, listMedications, updateMedication,
} from '../../api/medication';
import type { Medication } from '../../api/medication';
import { listMedicationTypes } from '../../api/medicationType';
import type { MedicationType } from '../../api/medicationType';
import { getErrorMessage } from '../../lib/errors';
import { notify } from '../../lib/notify';
import { medicationSchema } from '../../schemas/medicationSchema';
import type { MedicationFormData } from '../../schemas/medicationSchema';

const emptyForm: MedicationFormData = { name: '', laboratory: '', typeId: '' };

interface FormDialogProps {
  open: boolean;
  medication: Medication | null;
  types: MedicationType[];
  onClose: () => void;
  onSubmit: (data: MedicationFormData) => Promise<void>;
}

function MedicationFormDialog({ open, medication, types, onClose, onSubmit }: FormDialogProps) {
  const {
    register, control, handleSubmit, reset, formState: { errors, isSubmitting },
  } = useForm<MedicationFormData>({
    resolver: zodResolver(medicationSchema),
    defaultValues: emptyForm,
  });

  useEffect(() => {
    if (open) {
      reset(
        medication
          ? { name: medication.name, laboratory: medication.laboratory, typeId: medication.type.id }
          : emptyForm,
      );
    }
  }, [open, medication, reset]);

  return (
    <Dialog open={open} onClose={() => !isSubmitting && onClose()} maxWidth="xs" fullWidth>
      <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <DialogTitle>{medication ? 'Editar medicação' : 'Nova medicação'}</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '8px !important' }}>
          <TextField label="Nome" fullWidth {...register('name')} error={!!errors.name} helperText={errors.name?.message} />
          <TextField label="Laboratório" fullWidth {...register('laboratory')} error={!!errors.laboratory} helperText={errors.laboratory?.message} />
          <Controller
            name="typeId"
            control={control}
            render={({ field }) => (
              <TextField
                select
                label="Tipo"
                fullWidth
                {...field}
                error={!!errors.typeId}
                helperText={errors.typeId?.message}
              >
                {types.map((t) => (
                  <MenuItem key={t.id} value={t.id}>{t.name}</MenuItem>
                ))}
              </TextField>
            )}
          />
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

export function MedicationsTab() {
  const [rows, setRows] = useState<Medication[]>([]);
  const [types, setTypes] = useState<MedicationType[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Medication | null>(null);
  const [deleting, setDeleting] = useState<Medication | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const reload = () => {
    setLoading(true);
    setRefreshKey((k) => k + 1);
  };

  useEffect(() => {
    let active = true;
    Promise.all([listMedications(), listMedicationTypes()])
      .then(([meds, medTypes]) => {
        if (!active) return;
        setRows(meds);
        setTypes(medTypes);
      })
      .catch((error) => {
        if (active) notify.error(getErrorMessage(error));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshKey]);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (medication: Medication) => {
    setEditing(medication);
    setFormOpen(true);
  };

  const handleSubmit = async (data: MedicationFormData) => {
    try {
      if (editing) {
        await updateMedication(editing.id, data);
        notify.success('Medicação atualizada.');
      } else {
        await createMedication(data);
        notify.success('Medicação criada.');
      }
      setFormOpen(false);
      reload();
    } catch (error) {
      notify.error(getErrorMessage(error));
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setIsDeleting(true);
    try {
      await deleteMedication(deleting.id);
      notify.success('Medicação excluída.');
      setDeleting(null);
      reload();
    } catch (error) {
      notify.error(getErrorMessage(error));
    } finally {
      setIsDeleting(false);
    }
  };

  const columns: GridColDef<Medication>[] = [
    { field: 'name', headerName: 'Nome', flex: 1, minWidth: 180 },
    { field: 'laboratory', headerName: 'Laboratório', flex: 1, minWidth: 160 },
    {
      field: 'type',
      headerName: 'Tipo',
      flex: 1,
      minWidth: 160,
      valueGetter: (_value, row) => row.type?.name ?? '—',
    },
    {
      field: 'actions',
      headerName: 'Ações',
      sortable: false,
      filterable: false,
      width: 110,
      renderCell: (params) => (
        <>
          <Tooltip title="Editar">
            <IconButton size="small" onClick={() => openEdit(params.row)}>
              <EditIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Excluir">
            <IconButton size="small" color="error" onClick={() => setDeleting(params.row)}>
              <DeleteIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </>
      ),
    },
  ];

  return (
    <Paper variant="outlined" sx={{ p: 3, display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h6">Medicações</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
          Nova medicação
        </Button>
      </Box>

      <DataGrid
        rows={rows}
        columns={columns}
        loading={loading}
        initialState={{ pagination: { paginationModel: { pageSize: 10 } } }}
        pageSizeOptions={[10, 25, 50]}
        disableRowSelectionOnClick
        autoHeight
      />

      <MedicationFormDialog
        open={formOpen}
        medication={editing}
        types={types}
        onClose={() => setFormOpen(false)}
        onSubmit={handleSubmit}
      />

      <Dialog open={!!deleting} onClose={() => !isDeleting && setDeleting(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Excluir medicação</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Tem certeza que deseja excluir <strong>{deleting?.name}</strong>? Essa ação não pode ser desfeita.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleting(null)} disabled={isDeleting}>Cancelar</Button>
          <Button onClick={handleDelete} color="error" variant="contained" disabled={isDeleting}>
            {isDeleting ? 'Excluindo...' : 'Excluir'}
          </Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
}