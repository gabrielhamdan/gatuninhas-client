import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Button, Typography, IconButton, Chip, Link, Tooltip } from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import type { GridColDef, GridPaginationModel } from '@mui/x-data-grid';
import AddIcon from '@mui/icons-material/Add';
import UndoIcon from '@mui/icons-material/Undo';
import { listAdoptions, createAdoption, returnAdoption } from '../api/adoption';
import { AdoptionFormDialog } from '../components/AdoptionFormDialog';
import { ReturnAdoptionDialog } from '../components/ReturnAdoptionDialog';
import { notify } from '../lib/notify';
import { getErrorMessage } from '../lib/errors';
import { formatDate } from '../lib/dates';
import type { Adoption } from '../types/adoption';
import type { AdoptionFormData, ReturnAdoptionFormData } from '../schemas/adoptionSchema';

export function AdoptionsPage() {
  const navigate = useNavigate();
  const [rows, setRows] = useState<Adoption[]>([]);
  const [rowCount, setRowCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [paginationModel, setPaginationModel] = useState<GridPaginationModel>({ page: 0, pageSize: 10 });
  const [refreshKey, setRefreshKey] = useState(0);
  const [createOpen, setCreateOpen] = useState(false);
  const [returningAdoption, setReturningAdoption] = useState<Adoption | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const reloadAdoptions = () => {
    setLoading(true);
    setRefreshKey((k) => k + 1);
  };

  useEffect(() => {
    let active = true;
    listAdoptions(paginationModel.page, paginationModel.pageSize)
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

  const handleCreateSubmit = async (data: AdoptionFormData) => {
    setIsSubmitting(true);
    try {
      await createAdoption(data);
      notify.success('Adoção registrada.');
      setCreateOpen(false);
      reloadAdoptions();
    } catch (error) {
      notify.error(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReturnSubmit = async (data: ReturnAdoptionFormData) => {
    if (!returningAdoption) return;
    setIsSubmitting(true);
    try {
      await returnAdoption(returningAdoption.id, data);
      notify.success('Devolução registrada.');
      setReturningAdoption(null);
      reloadAdoptions();
    } catch (error) {
      notify.error(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const columns: GridColDef<Adoption>[] = [
    {
      field: 'kittyName',
      headerName: 'Gatinho',
      flex: 1,
      minWidth: 150,
      renderCell: (params) => (
        <Link
          component="button"
          variant="body2"
          underline="hover"
          onClick={() => navigate(`/kitties/${params.row.kittyId}`)}
        >
          {params.row.kittyName}
        </Link>
      ),
    },
    {
      field: 'adopterName',
      headerName: 'Adotante',
      flex: 1,
      minWidth: 160,
      renderCell: (params) => (
        <Link
          component="button"
          variant="body2"
          underline="hover"
          onClick={() => navigate(`/adopters/${params.row.adopterId}`)}
        >
          {params.row.adopterName}
        </Link>
      ),
    },
    {
      field: 'adoptionDate',
      headerName: 'Data da adoção',
      width: 140,
      valueFormatter: (value: string) => formatDate(value) ?? '—',
    },
    {
      field: 'status',
      headerName: 'Situação',
      width: 120,
      sortable: false,
      renderCell: (params) => (
        <Chip
          size="small"
          label={params.row.returnDate ? 'Devolvido' : 'Ativa'}
          color={params.row.returnDate ? 'warning' : 'success'}
        />
      ),
    },
    {
      field: 'returnDate',
      headerName: 'Data da devolução',
      width: 150,
      valueFormatter: (value: string | null) => formatDate(value) ?? '—',
    },
    {
      field: 'returnReason',
      headerName: 'Motivo da devolução',
      flex: 1,
      minWidth: 170,
      valueFormatter: (value: string | null) => value || '—',
    },
    {
      field: 'actions',
      headerName: 'Ações',
      sortable: false,
      filterable: false,
      width: 80,
      renderCell: (params) =>
        params.row.returnDate ? null : (
          <Tooltip title="Registrar devolução">
            <IconButton
              size="small"
              color="warning"
              onClick={() => setReturningAdoption(params.row)}
            >
              <UndoIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        ),
    },
  ];

  return (
    <>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="h5">Adoções</Typography>
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setCreateOpen(true)}>
            Nova adoção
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
        />
      </Box>

      <AdoptionFormDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSubmit={handleCreateSubmit}
        isSubmitting={isSubmitting}
      />

      <ReturnAdoptionDialog
        open={!!returningAdoption}
        onClose={() => setReturningAdoption(null)}
        onSubmit={handleReturnSubmit}
        adoption={returningAdoption}
        isSubmitting={isSubmitting}
      />
    </>
  );
}
