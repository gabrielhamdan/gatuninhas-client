import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Button, Typography, IconButton, Chip } from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import type { GridColDef, GridPaginationModel } from '@mui/x-data-grid';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import AddIcon from '@mui/icons-material/Add';
import { listAdopters, createAdopter, updateAdopter, deleteAdopter } from '../api/adopter';
import { AdopterFormDialog } from '../components/AdopterFormDialog';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { notify } from '../lib/notify';
import { getErrorMessage } from '../lib/errors';
import { formatCpf, formatPhone } from '../lib/formatters';
import type { Adopter } from '../types/adopter';
import type { AdopterFormData } from '../schemas/adopterSchema';

export function AdoptersPage() {
  const navigate = useNavigate();
  const [rows, setRows] = useState<Adopter[]>([]);
  const [rowCount, setRowCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [paginationModel, setPaginationModel] = useState<GridPaginationModel>({ page: 0, pageSize: 10 });
  const [refreshKey, setRefreshKey] = useState(0);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingAdopter, setEditingAdopter] = useState<Adopter | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pendingAdopter, setPendingAdopter] = useState<Adopter | null>(null);

  const reloadAdopters = () => {
    setLoading(true);
    setRefreshKey((k) => k + 1);
  };

  useEffect(() => {
    let active = true;
    listAdopters(paginationModel.page, paginationModel.pageSize)
      .then((data) => {
        if (!active) return;
        setRows(data.content);
        setRowCount(data.totalPages * paginationModel.pageSize);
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
  }, [paginationModel, refreshKey]);

  const handleOpenCreate = () => {
    setEditingAdopter(null);
    setDialogOpen(true);
  };

  const handleOpenEdit = (adopter: Adopter) => {
    setEditingAdopter(adopter);
    setDialogOpen(true);
  };

  const handleFormSubmit = async (data: AdopterFormData) => {
    setIsSubmitting(true);
    try {
      if (editingAdopter) {
        await updateAdopter({ id: editingAdopter.id, ...data });
        notify.success('Adotante atualizado.');
        setDialogOpen(false);
        reloadAdopters();
      } else {
        const created = await createAdopter(data);
        notify.success('Adotante cadastrado.');
        setDialogOpen(false);
        navigate(`/adopters/${created.id}`);
      }
    } catch (error) {
      notify.error(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string | undefined) => {
    if (!id) return;
    try {
      await deleteAdopter(id);
      notify.success('Adotante removido.');
      setPendingAdopter(null);
      reloadAdopters();
    } catch (error) {
      notify.error(getErrorMessage(error));
    }
  };

  const columns: GridColDef<Adopter>[] = [
    { field: 'name', headerName: 'Nome', flex: 1, minWidth: 160 },
    {
      field: 'phone',
      headerName: 'Telefone',
      width: 150,
      valueFormatter: (value: string) => formatPhone(value),
    },
    { field: 'email', headerName: 'E-mail', flex: 1, minWidth: 180 },
    {
      field: 'cpf',
      headerName: 'CPF',
      width: 140,
      valueFormatter: (value: string) => formatCpf(value),
    },
    {
      field: 'kitties',
      headerName: 'Adoções',
      width: 140,
      sortable: false,
      renderCell: (params) => {
        const count = params.row.kitties.length;
        return (
          <Chip
            size="small"
            label={count === 0 ? 'Nenhuma' : count === 1 ? '1 gatinho' : `${count} gatinhos`}
            color={count > 0 ? 'success' : 'default'}
          />
        );
      },
    },
    {
      field: 'actions',
      headerName: 'Ações',
      sortable: false,
      filterable: false,
      width: 90,
      renderCell: (params) => (
        <Box sx={{ display: 'flex', alignItems: 'center', height: '100%' }}>
          <IconButton
            size="small"
            onClick={(e) => {
              e.stopPropagation();
              handleOpenEdit(params.row);
            }}
          >
            <EditIcon fontSize="small" />
          </IconButton>
          <IconButton
            size="small"
            onClick={(e) => {
              e.stopPropagation();
              setPendingAdopter(params.row);
            }}
          >
            <DeleteIcon fontSize="small" />
          </IconButton>
        </Box>
      ),
    },
  ];

  return (
    <>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="h5">Cadastro de adotantes</Typography>
          <Button variant="contained" startIcon={<AddIcon />} onClick={handleOpenCreate}>
            Cadastrar adotante
          </Button>
        </Box>

        <DataGrid
          rows={rows}
          columns={columns}
          rowCount={rowCount}
          loading={loading}
          paginationMode="server"
          paginationModel={paginationModel}
          onPaginationModelChange={(model) => {
            setLoading(true);
            setPaginationModel(model);
          }}
          pageSizeOptions={[10, 25, 50]}
          disableRowSelectionOnClick
          autoHeight
          onRowClick={(params) => navigate(`/adopters/${params.row.id}`)}
        />

        <AdopterFormDialog
          open={dialogOpen}
          onClose={() => setDialogOpen(false)}
          onSubmit={handleFormSubmit}
          adopter={editingAdopter}
          isSubmitting={isSubmitting}
        />
      </Box>

      <ConfirmDialog
        open={!!pendingAdopter}
        title="Excluir adotante"
        message={`Deseja realmente excluir ${pendingAdopter?.name}? Essa ação é irreversível.`}
        confirmLabel="Excluir"
        onConfirm={() => handleDelete(pendingAdopter?.id)}
        onCancel={() => setPendingAdopter(null)}
      />
    </>
  );
}
