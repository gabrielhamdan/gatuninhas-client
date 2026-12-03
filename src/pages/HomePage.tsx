import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Card,
  CardContent,
  Chip,
  Link,
  Paper,
  Skeleton,
  Typography,
} from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import type { GridColDef, GridPaginationModel } from '@mui/x-data-grid';
import PetsIcon from '@mui/icons-material/Pets';
import VolunteerActivismIcon from '@mui/icons-material/VolunteerActivism';
import LocalHospitalIcon from '@mui/icons-material/LocalHospital';
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import VaccinesIcon from '@mui/icons-material/Vaccines';
import { useAuth } from '../auth/AuthContext';
import { getDashboardSummary, type DashboardSummary } from '../api/dashboard';
import { listPendingNeuter, type PendingNeuter } from '../api/kitty';
import { listOverdueBoosters, type OverdueBooster } from '../api/clinicalHistory';
import { formatDate } from '../lib/dates';
import { notify } from '../lib/notify';
import { getErrorMessage } from '../lib/errors';

function StatCard({
  title,
  value,
  subtitle,
  icon,
  loading,
}: {
  title: string;
  value?: number;
  subtitle?: string;
  icon: React.ReactNode;
  loading: boolean;
}) {
  return (
    <Card variant="outlined">
      <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'text.secondary' }}>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>{title}</Typography>
          {icon}
        </Box>
        {loading ? (
          <Skeleton variant="text" width={64} height={40} />
        ) : (
          <Typography variant="h4" sx={{ fontWeight: 700 }}>{value ?? '—'}</Typography>
        )}
        {subtitle && (
          <Typography variant="caption" color="text.secondary">{subtitle}</Typography>
        )}
      </CardContent>
    </Card>
  );
}

function OverdueBoostersPanel() {
  const navigate = useNavigate();
  const [rows, setRows] = useState<OverdueBooster[]>([]);
  const [rowCount, setRowCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [paginationModel, setPaginationModel] = useState<GridPaginationModel>({ page: 0, pageSize: 5 });

  useEffect(() => {
    let active = true;
    listOverdueBoosters(paginationModel.page, paginationModel.pageSize)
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
  }, [paginationModel]);

  const columns: GridColDef<OverdueBooster>[] = [
    {
      field: 'kittyName',
      headerName: 'Gatinho',
      flex: 1,
      minWidth: 130,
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
      field: 'medication',
      headerName: 'Medicação',
      flex: 1,
      minWidth: 130,
      valueGetter: (_, row) => row.medication.name,
    },
    {
      field: 'boosterDate',
      headerName: 'Previsto para',
      width: 120,
      renderCell: (params) => (
        <Chip size="small" color="error" label={formatDate(params.row.boosterDate) ?? '—'} />
      ),
    },
  ];

  return (
    <Paper variant="outlined" sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <VaccinesIcon color="error" fontSize="small" />
        <Typography variant="h6">Reforços vencidos</Typography>
      </Box>
      <DataGrid
        rows={rows}
        getRowId={(row) => row.prescriptionId}
        columns={columns}
        rowCount={rowCount}
        loading={loading}
        paginationMode="server"
        paginationModel={paginationModel}
        onPaginationModelChange={(model) => {
          setLoading(true);
          setPaginationModel(model);
        }}
        pageSizeOptions={[5, 10, 25]}
        disableRowSelectionOnClick
        autoHeight
        localeText={{ noRowsLabel: 'Nenhum reforço vencido.' }}
      />
    </Paper>
  );
}

function PendingNeuterPanel() {
  const navigate = useNavigate();
  const [rows, setRows] = useState<PendingNeuter[]>([]);
  const [rowCount, setRowCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [paginationModel, setPaginationModel] = useState<GridPaginationModel>({ page: 0, pageSize: 5 });

  useEffect(() => {
    let active = true;
    listPendingNeuter(paginationModel.page, paginationModel.pageSize)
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
  }, [paginationModel]);

  const columns: GridColDef<PendingNeuter>[] = [
    {
      field: 'name',
      headerName: 'Gatinho',
      flex: 1,
      minWidth: 130,
      renderCell: (params) => (
        <Link
          component="button"
          variant="body2"
          underline="hover"
          onClick={() => navigate(`/kitties/${params.row.kittyId}`)}
        >
          {params.row.name}
        </Link>
      ),
    },
    {
      field: 'birthDate',
      headerName: 'Nascimento',
      width: 150,
      valueFormatter: (_, row) =>
        `${formatDate(row.birthDate) ?? '—'}${row.precision === 'APPROXIMATE' ? ' (aprox.)' : ''}`,
    },
    {
      field: 'ageInMonths',
      headerName: 'Idade',
      width: 110,
      renderCell: (params) => (
        <Chip size="small" color="warning" label={`${params.row.ageInMonths} meses`} />
      ),
    },
  ];

  return (
    <Paper variant="outlined" sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <WarningAmberIcon color="warning" fontSize="small" />
        <Typography variant="h6">Castrações pendentes</Typography>
      </Box>
      <DataGrid
        rows={rows}
        getRowId={(row) => row.kittyId}
        columns={columns}
        rowCount={rowCount}
        loading={loading}
        paginationMode="server"
        paginationModel={paginationModel}
        onPaginationModelChange={(model) => {
          setLoading(true);
          setPaginationModel(model);
        }}
        pageSizeOptions={[5, 10, 25]}
        disableRowSelectionOnClick
        autoHeight
        localeText={{ noRowsLabel: 'Nenhuma castração pendente.' }}
      />
    </Paper>
  );
}

export function HomePage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(true);

  useEffect(() => {
    let active = true;
    getDashboardSummary()
      .then((data) => {
        if (active) setSummary(data);
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setSummaryLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <Typography variant="h5">Olá, {user?.name}</Typography>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(4, 1fr)' },
          gap: 2,
        }}
      >
        <StatCard
          title="Gatinhos resgatados"
          value={summary?.activeKitties}
          subtitle={summary ? `${summary.kittiesByStatus.forAdoption} para adoção` : undefined}
          icon={<PetsIcon fontSize="small" />}
          loading={summaryLoading}
        />
          <StatCard
            title="Adoções no mês"
            value={summary?.adoptionsThisMonth}
            subtitle={summary ? `${summary.totalAdoptions} no total` : undefined}
            icon={<VolunteerActivismIcon fontSize="small" />}
            loading={summaryLoading}
          />
        <StatCard
          title="Em quarentena"
          value={summary?.kittiesByStatus.quarantine}
          subtitle="Recém-chegados ou devolvidos"
          icon={<HourglassEmptyIcon fontSize="small" />}
          loading={summaryLoading}
        />
        <StatCard
          title="Em tratamento"
          value={summary?.kittiesByStatus.underTreatment}
          subtitle="Acompanhamento clínico"
          icon={<LocalHospitalIcon fontSize="small" />}
          loading={summaryLoading}
        />
      </Box>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' },
          gap: 2,
          alignItems: 'start',
        }}
      >
        <OverdueBoostersPanel />
        <PendingNeuterPanel />
      </Box>
    </Box>
  );
}
