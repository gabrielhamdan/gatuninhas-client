import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Paper,
  Chip,
  Tabs,
  Tab,
  CircularProgress,
  IconButton,
  Divider,
  Link,
} from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import type { GridColDef, GridPaginationModel } from '@mui/x-data-grid';
import EditIcon from '@mui/icons-material/Edit';
import { getAdopter, updateAdopter, listAdopterAdoptions } from '../api/adopter';
import { AdopterFormDialog } from '../components/AdopterFormDialog';
import { notify } from '../lib/notify';
import { getErrorMessage } from '../lib/errors';
import { formatDate } from '../lib/dates';
import { formatCpf, formatPhone } from '../lib/formatters';
import type { Adopter, AdopterAdoption } from '../types/adopter';
import type { AdopterFormData } from '../schemas/adopterSchema';

interface TabPanelProps {
  children: React.ReactNode;
  value: number;
  index: number;
}

function TabPanel({ children, value, index }: TabPanelProps) {
  if (value !== index) return null;
  return <Box sx={{ maxWidth: '100%' }}>{children}</Box>;
}

function AdopterAdoptionsTab({ adopterId }: { adopterId: string }) {
  const navigate = useNavigate();
  const [rows, setRows] = useState<AdopterAdoption[]>([]);
  const [rowCount, setRowCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [paginationModel, setPaginationModel] = useState<GridPaginationModel>({ page: 0, pageSize: 10 });

  useEffect(() => {
    let active = true;
    listAdopterAdoptions(adopterId, paginationModel.page, paginationModel.pageSize)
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
  }, [adopterId, paginationModel]);

  const columns: GridColDef<AdopterAdoption>[] = [
    {
      field: 'kittyName',
      headerName: 'Gatinho',
      flex: 1,
      minWidth: 160,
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
      field: 'adoptionDate',
      headerName: 'Data da adoção',
      width: 150,
      valueFormatter: (value: string) => formatDate(value) ?? '—',
    },
    {
      field: 'status',
      headerName: 'Situação',
      width: 130,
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
      width: 160,
      valueFormatter: (value: string | null) => formatDate(value) ?? '—',
    },
    {
      field: 'returnReason',
      headerName: 'Motivo da devolução',
      flex: 1,
      minWidth: 180,
      valueFormatter: (value: string | null) => value || '—',
    },
  ];

  return (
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
  );
}

export function AdopterDetailPage() {
  const { id } = useParams<{ id: string }>();

  const [adopter, setAdopter] = useState<Adopter | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState(0);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!id) return;
    let active = true;
    getAdopter(id)
      .then((data) => {
        if (active) setAdopter(data);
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
  }, [id]);

  const handleEditSubmit = async (data: AdopterFormData) => {
    if (!adopter) return;
    setIsSubmitting(true);
    try {
      const updated = await updateAdopter({ id: adopter.id, ...data });
      setAdopter(updated);
      notify.success('Alterações salvas.');
      setDialogOpen(false);
    } catch (error) {
      notify.error(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!adopter) {
    return <Typography>Adotante não encontrado.</Typography>;
  }

  const activeCount = new Set(
    adopter.kitties.filter(k => k.adopted).map(k => k.id)
  ).size;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <Paper elevation={3} sx={{ p: 3, display: 'flex', flexDirection: 'column', gap: 3, position: 'relative' }}>
        <IconButton
          onClick={() => setDialogOpen(true)}
          sx={{ position: 'absolute', top: 12, right: 12 }}
        >
          <EditIcon />
        </IconButton>

        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
          <Typography variant="h4" sx={{ textTransform: 'uppercase', fontWeight: 700, pr: 5 }}>
            {adopter.name}
          </Typography>

          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', my: 1 }}>
            <Chip
              label={
                activeCount === 0
                  ? 'Nenhuma adoção ativa'
                  : activeCount === 1
                    ? '1 adoção ativa'
                    : `${activeCount} adoções ativas`
              }
              color={activeCount > 0 ? 'success' : 'default'}
            />
          </Box>

          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2, mt: 1 }}>
            <Box>
              <Typography variant="body2" sx={{ fontWeight: 'bold' }} color="text.secondary">Telefone</Typography>
              <Typography>{formatPhone(adopter.phone)}</Typography>
            </Box>
            <Box>
              <Typography variant="body2" sx={{ fontWeight: 'bold' }} color="text.secondary">E-mail</Typography>
              <Typography>{adopter.email}</Typography>
            </Box>
            <Box>
              <Typography variant="body2" sx={{ fontWeight: 'bold' }} color="text.secondary">CPF</Typography>
              <Typography>{formatCpf(adopter.cpf)}</Typography>
            </Box>
            <Box>
              <Typography variant="body2" sx={{ fontWeight: 'bold' }} color="text.secondary">Data de nascimento</Typography>
              <Typography>{formatDate(adopter.birthDate) ?? '—'}</Typography>
            </Box>
          </Box>
        </Box>

        <Divider />

        <Tabs value={tab} onChange={(_, value) => setTab(value)} variant="scrollable" scrollButtons="auto">
          <Tab label="Dados cadastrais" />
          <Tab label="Histórico de adoções" />
        </Tabs>

        <TabPanel value={tab} index={0}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <Box>
              <Typography variant="body2" sx={{ fontWeight: 'bold' }} color="text.secondary">Endereço</Typography>
              <Typography>{adopter.address || '—'}</Typography>
            </Box>
            <Box>
              <Typography variant="body2" sx={{ fontWeight: 'bold' }} color="text.secondary">Profissão</Typography>
              <Typography>{adopter.profession || '—'}</Typography>
            </Box>
            <Box>
              <Typography variant="body2" sx={{ fontWeight: 'bold' }} color="text.secondary">Instagram</Typography>
              <Typography>{adopter.instagram || '—'}</Typography>
            </Box>
          </Box>
        </TabPanel>

        <TabPanel value={tab} index={1}>
          <AdopterAdoptionsTab adopterId={adopter.id} />
        </TabPanel>
      </Paper>

      <AdopterFormDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onSubmit={handleEditSubmit}
        adopter={adopter}
        isSubmitting={isSubmitting}
      />
    </Box>
  );
}
