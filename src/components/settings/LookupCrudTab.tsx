import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  IconButton,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import type { GridColDef } from '@mui/x-data-grid';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import { getErrorMessage } from '../../lib/errors';
import { notify } from '../../lib/notify';

interface LookupItem {
  id: string | number;
  name: string;
}

interface LookupCrudTabProps<T extends LookupItem> {
  title: string;
  /** Ex.: "tipo de exame" (usado nas mensagens) */
  itemLabel: string;
  list: () => Promise<T[]>;
  create: (name: string) => Promise<T>;
  update: (id: T['id'], name: string) => Promise<T>;
  remove: (id: T['id']) => Promise<unknown>;
}

export function LookupCrudTab<T extends LookupItem>({
  title,
  itemLabel,
  list,
  create,
  update,
  remove,
}: LookupCrudTabProps<T>) {
  const [rows, setRows] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [newName, setNewName] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [deleting, setDeleting] = useState<T | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const label = itemLabel.charAt(0).toUpperCase() + itemLabel.slice(1);

  const reload = () => {
    setLoading(true);
    setRefreshKey((k) => k + 1);
  };

  useEffect(() => {
    let active = true;
    list()
      .then((data) => {
        if (active) setRows(data);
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey]);

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    const name = newName.trim();
    if (!name) return;

    setIsCreating(true);
    try {
      await create(name);
      notify.success(`${label} criado.`);
      setNewName('');
      reload();
    } catch (error) {
      notify.error(getErrorMessage(error));
    } finally {
      setIsCreating(false);
    }
  };

  const processRowUpdate = async (newRow: T, oldRow: T) => {
    const name = newRow.name.trim();
    if (name === oldRow.name) return oldRow;
    if (!name) throw new Error('O nome é obrigatório.');

    const updated = await update(newRow.id, name);
    notify.success(`${label} atualizado.`);
    return updated;
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setIsDeleting(true);
    try {
      await remove(deleting.id);
      notify.success(`${label} excluído.`);
      setDeleting(null);
      reload();
    } catch (error) {
      notify.error(getErrorMessage(error));
    } finally {
      setIsDeleting(false);
    }
  };

  const columns: GridColDef<T>[] = [
    {
      field: 'name',
      headerName: 'Nome',
      flex: 1,
      minWidth: 200,
      editable: true,
    },
    {
      field: 'actions',
      headerName: 'Ações',
      sortable: false,
      filterable: false,
      width: 80,
      renderCell: (params) => (
        <Tooltip title="Excluir">
          <IconButton size="small" color="error" onClick={() => setDeleting(params.row)}>
            <DeleteIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      ),
    },
  ];

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box
        component="form"
        onSubmit={handleCreate}
        noValidate
        sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}
      >
        <Typography variant="h6" sx={{ mr: 'auto' }}>
          {title}
        </Typography>
        <TextField
          size="small"
          label={`Novo ${itemLabel}`}
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          sx={{ minWidth: 260 }}
        />
        <Button
          type="submit"
          variant="contained"
          startIcon={<AddIcon />}
          disabled={!newName.trim() || isCreating}
        >
          Adicionar
        </Button>
      </Box>

      <Typography variant="caption" color="text.secondary">
        Dê um duplo clique no nome para editar. Enter salva, Esc cancela.
      </Typography>

      <DataGrid
        rows={rows}
        columns={columns}
        loading={loading}
        processRowUpdate={processRowUpdate}
        onProcessRowUpdateError={(error) => notify.error(getErrorMessage(error))}
        initialState={{ pagination: { paginationModel: { pageSize: 10 } } }}
        pageSizeOptions={[10, 25, 50]}
        disableRowSelectionOnClick
        autoHeight
      />

      <Dialog open={!!deleting} onClose={() => !isDeleting && setDeleting(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Excluir {itemLabel}</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Tem certeza que deseja excluir <strong>{deleting?.name}</strong>? Essa ação não pode ser desfeita.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleting(null)} disabled={isDeleting}>
            Cancelar
          </Button>
          <Button onClick={handleDelete} color="error" variant="contained" disabled={isDeleting}>
            {isDeleting ? 'Excluindo...' : 'Excluir'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}