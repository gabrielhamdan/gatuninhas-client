import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Typography, Avatar, Paper, Chip, Tabs, Tab,
  ImageList, ImageListItem, CircularProgress, IconButton,
  Divider, Modal, Button, Link, Tooltip, Menu, MenuItem,
} from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import type { GridColDef, GridPaginationModel } from '@mui/x-data-grid';
import CameraAltIcon from '@mui/icons-material/CameraAlt';
import EditIcon from '@mui/icons-material/Edit';
import FavoriteIcon from '@mui/icons-material/Favorite';
import BoltIcon from '@mui/icons-material/Bolt';
import ReportProblemIcon from '@mui/icons-material/ReportProblem';
import TheaterComedyIcon from '@mui/icons-material/TheaterComedy';
import QuestionMarkIcon from '@mui/icons-material/QuestionMark';
import SnoozeIcon from '@mui/icons-material/Snooze';
import AddIcon from '@mui/icons-material/Add';
import VolunteerActivismIcon from '@mui/icons-material/VolunteerActivism';
import UndoIcon from '@mui/icons-material/Undo';
import ArrowDropDownIcon from '@mui/icons-material/ArrowDropDown';
import DeleteIcon from '@mui/icons-material/Delete';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import {
  getKitty,
  updateKitty,
  updateKittyStatus,
  updateKittyProfileImage,
  addKittyImages,
  deleteKittyImage,
  setKittyPersonality,
  exportKittyData,
} from '../api/kitty';
import { createAdoption, listKittyAdoptions, returnAdoption } from '../api/adoption';
import { KittyFormDialog } from '../components/KittyFormDialog';
import { AdoptionFormDialog } from '../components/AdoptionFormDialog';
import { ReturnAdoptionDialog } from '../components/ReturnAdoptionDialog';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { TraitScale } from '../components/TraitScale';
import { kittySexLabels } from '../schemas/kittySchema';
import { notify } from '../lib/notify';
import { getErrorMessage } from '../lib/errors';
import { formatDate } from '../lib/dates';
import { useAuth } from '../auth/AuthContext';
import type { Kitty, KittyPersonality } from '../types/kitty';
import type { Adoption } from '../types/adoption';
import type { KittyFormData } from '../schemas/kittySchema';
import type { AdoptionFormData, ReturnAdoptionFormData } from '../schemas/adoptionSchema';
import { ClinicalHistoryTab } from '../components/kitty/ClinicalHistoryTab';
import { editableKittyStatusOptions, kittyStatusColors, kittyStatusLabels } from '../schemas/kittyStatus';
import type { KittyStatus } from '../schemas/kittyStatus';

interface TabPanelProps {
  children: React.ReactNode;
  value: number;
  index: number;
}

function TabPanel({ children, value, index }: TabPanelProps) {
  if (value !== index) return null;
  return (
    <Box sx={{ maxWidth: '100%' }}>
      {children}
    </Box>
  );
}

const defaultPersonality = (id: string): KittyPersonality => ({
  id, affection: 3, energy: 3, curiosity: 3, shyness: 3, sleepiness: 3, fear: 3,
});

function KittyAdoptionsTab({
  kittyId,
  refreshKey,
  onReturn,
}: {
  kittyId: string;
  refreshKey: number;
  onReturn: (adoption: Adoption) => void;
}) {
  const navigate = useNavigate();
  const [rows, setRows] = useState<Adoption[]>([]);
  const [rowCount, setRowCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [paginationModel, setPaginationModel] = useState<GridPaginationModel>({ page: 0, pageSize: 10 });

  useEffect(() => {
    let active = true;
    listKittyAdoptions(kittyId, paginationModel.page, paginationModel.pageSize)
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
  }, [kittyId, paginationModel, refreshKey]);

  const columns: GridColDef<Adoption>[] = [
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
    {
      field: 'actions',
      headerName: 'Ações',
      sortable: false,
      filterable: false,
      width: 80,
      renderCell: (params) =>
        params.row.returnDate ? null : (
          <Tooltip title="Registrar devolução">
            <IconButton size="small" color="warning" onClick={() => onReturn(params.row)}>
              <UndoIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        ),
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

export function KittyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const [kitty, setKitty] = useState<Kitty | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState(0);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);
  const [personality, setPersonality] = useState<KittyPersonality>(defaultPersonality(''));
  const [activeAdoption, setActiveAdoption] = useState<Adoption | null>(null);
  const [adoptionDialogOpen, setAdoptionDialogOpen] = useState(false);
  const [returningAdoption, setReturningAdoption] = useState<Adoption | null>(null);
  const [adoptionSubmitting, setAdoptionSubmitting] = useState(false);
  const [adoptionRefreshKey, setAdoptionRefreshKey] = useState(0);
  const [profileImageUploading, setProfileImageUploading] = useState(false);
  const [galleryUploading, setGalleryUploading] = useState(false);
  const [pendingDeleteImage, setPendingDeleteImage] = useState<string | null>(null);
  const [statusMenuAnchor, setStatusMenuAnchor] = useState<HTMLElement | null>(null);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (kitty) setPersonality(kitty.personality ?? defaultPersonality(kitty.id));
  }, [kitty]);

  const handleTraitChange = async (trait: keyof Omit<KittyPersonality, 'id'>, value: number) => {
    if (!personality) return;
    const previous = personality;
    const next = { ...personality, [trait]: value };
    setPersonality(next);
    try {
      await setKittyPersonality(next);
      notify.success('Traço alterado.');
    } catch (error) {
      setPersonality(previous);
      notify.error(getErrorMessage(error));
    }
  };

  const fetchKitty = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await getKitty(id);
      setKitty(data);
    } catch (error) {
      notify.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchKitty();
  }, [fetchKitty]);

  useEffect(() => {
    if (!isAdmin || !kitty || kitty.status !== 'ADOPTED') {
      return;
    }
    let active = true;
    listKittyAdoptions(kitty.id, 0, 20)
      .then((data) => {
        if (!active) return;
        setActiveAdoption(data.content.find((a) => !a.returnDate) ?? null);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [isAdmin, kitty, adoptionRefreshKey]);

  const handleAdoptionSubmit = async (data: AdoptionFormData) => {
    setAdoptionSubmitting(true);
    try {
      await createAdoption(data);
      notify.success('Adoção registrada.');
      setAdoptionDialogOpen(false);
      setAdoptionRefreshKey((k) => k + 1);
      fetchKitty();
    } catch (error) {
      notify.error(getErrorMessage(error));
    } finally {
      setAdoptionSubmitting(false);
    }
  };

  const handleReturnSubmit = async (data: ReturnAdoptionFormData) => {
    if (!returningAdoption) return;
    setAdoptionSubmitting(true);
    try {
      await returnAdoption(returningAdoption.id, data);
      notify.success('Devolução registrada.');
      setReturningAdoption(null);
      setActiveAdoption(null);
      setAdoptionRefreshKey((k) => k + 1);
      fetchKitty();
    } catch (error) {
      notify.error(getErrorMessage(error));
    } finally {
      setAdoptionSubmitting(false);
    }
  };

  const handleEditSubmit = async (data: KittyFormData) => {
    if (!kitty) return;
    setIsSubmitting(true);
    try {
      await updateKitty({
        id: kitty.id,
        name: data.name,
        status: data.status,
        sex: data.sex,
        neuteredDate: data.neuteredDate,
        dob: {
          date: data.dob.precision === 'UNKNOWN' ? null : data.dob.date,
          precision: data.dob.precision,
        },
        coat: {
          id: data.coat.id,
          type: data.coat.type
        },
        intakeNotes: data.intakeNotes,
        temperament: data.temperament,
        observations: data.observations,
      });
      notify.success('Alterações salvas.');
      setDialogOpen(false);
      fetchKitty();
    } catch (error) {
      notify.error(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStatusChange = async (status: KittyStatus) => {
    setStatusMenuAnchor(null);
    if (!kitty || kitty.status === status) return;
    try {
      const updated = await updateKittyStatus(kitty.id, status);
      setKitty(updated);
      notify.success('Status alterado.');
    } catch (error) {
      notify.error(getErrorMessage(error));
    }
  };

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !kitty) return;
    setProfileImageUploading(true);
    try {
      const updated = await updateKittyProfileImage(kitty.id, file);
      setKitty(updated);
      notify.success('Foto de perfil atualizada.');
    } catch (error) {
      notify.error(getErrorMessage(error));
    } finally {
      setProfileImageUploading(false);
    }
  };

  const handleGalleryImagesChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = '';
    if (files.length === 0 || !kitty) return;
    setGalleryUploading(true);
    try {
      const updated = await addKittyImages(kitty.id, files);
      setKitty(updated);
      notify.success(files.length === 1 ? 'Imagem adicionada.' : `${files.length} imagens adicionadas.`);
    } catch (error) {
      notify.error(getErrorMessage(error));
    } finally {
      setGalleryUploading(false);
    }
  };

  const handleDeleteImage = async () => {
    if (!pendingDeleteImage) return;
    try {
      const updated = await deleteKittyImage(pendingDeleteImage);
      setKitty(updated);
      if (lightboxSrc === pendingDeleteImage) setLightboxSrc(null);
      setPendingDeleteImage(null);
      notify.success('Imagem removida.');
    } catch (error) {
      notify.error(getErrorMessage(error));
    }
  };

  const handleExport = async () => {
    if (!kitty) return;
    setExporting(true);
    try {
      await exportKittyData(kitty.id);
    } catch (error) {
      notify.error(getErrorMessage(error));
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!kitty) {
    return <Typography>Gatinho não encontrado.</Typography>;
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <Paper elevation={3} sx={{ p: 3, display: 'flex', flexDirection: 'column', gap: 3, position: 'relative' }}>

        <Tooltip title="Baixar ficha">
          <span style={{ position: 'absolute', top: 12, right: 56 }}>
            <IconButton onClick={handleExport} disabled={exporting}>
              {exporting ? <CircularProgress size={24} /> : <PictureAsPdfIcon />}
            </IconButton>
          </span>
        </Tooltip>

        <IconButton
          onClick={() => setDialogOpen(true)}
          sx={{ position: 'absolute', top: 12, right: 12 }}
        >
          <EditIcon />
        </IconButton>


        <Box sx={{ display: 'flex', gap: 4, flexWrap: 'wrap', alignItems: 'center' }}>
          <Box
            component="label"
            sx={{
              position: 'relative',
              width: 250,
              height: 250,
              borderRadius: 1,
              overflow: 'hidden',
              cursor: 'pointer',
              display: 'block',
              '&:hover .photo-overlay': { opacity: 1 },
            }}
          >
            <Avatar
              src={kitty.profileImage ?? undefined}
              alt={kitty.name}
              variant="rounded"
              sx={{ width: '100%', height: '100%' }}
            />
            <Box
              className="photo-overlay"
              sx={{
                position: 'absolute',
                inset: 0,
                bgcolor: 'rgba(0,0,0,0.5)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                opacity: profileImageUploading ? 1 : 0,
                transition: 'opacity 0.2s',
              }}
            >
              {profileImageUploading ? (
                <CircularProgress size={32} sx={{ color: '#fff' }} />
              ) : (
                <CameraAltIcon sx={{ color: '#fff', fontSize: 32 }} />
              )}
            </Box>
            <input type="file" accept="image/*" hidden disabled={profileImageUploading} onChange={handlePhotoChange} />
          </Box>

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
            <Typography variant="h4" sx={{ textTransform: 'uppercase', fontWeight: 700 }}>
              {kitty.name}
            </Typography>
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap', my: 1 }}>
              <Chip label={kittySexLabels[kitty.sex]} />
              <Chip label={kitty.neuteredDate ? 'castrado' : 'não castrado'} />
              <Tooltip title={kitty.status === 'ADOPTED' ? 'Status gerenciado por adoção/devolução' : 'Alterar status'}>
                <Chip
                  label={kittyStatusLabels[kitty.status as KittyStatus] ?? kitty.status}
                  color={kittyStatusColors[kitty.status as KittyStatus] ?? 'default'}
                  onClick={kitty.status !== 'ADOPTED' ? (e) => setStatusMenuAnchor(e.currentTarget) : undefined}
                  onDelete={kitty.status !== 'ADOPTED' ? (e) => setStatusMenuAnchor(e.currentTarget) : undefined}
                  deleteIcon={kitty.status !== 'ADOPTED' ? <ArrowDropDownIcon /> : undefined}
                />
              </Tooltip>
              <Menu
                anchorEl={statusMenuAnchor}
                open={!!statusMenuAnchor}
                onClose={() => setStatusMenuAnchor(null)}
              >
                {editableKittyStatusOptions.map((option) => (
                  <MenuItem
                    key={option}
                    selected={option === kitty.status}
                    onClick={() => handleStatusChange(option)}
                  >
                    {kittyStatusLabels[option]}
                  </MenuItem>
                ))}
              </Menu>
              {isAdmin && kitty.status !== 'ADOPTED' && kitty.status !== 'DECEASED' && kitty.status !== 'MISSING' && (
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<VolunteerActivismIcon />}
                  onClick={() => setAdoptionDialogOpen(true)}
                >
                  Registrar adoção
                </Button>
              )}
              {isAdmin && kitty.status === 'ADOPTED' && activeAdoption && (
                <>
                  <Chip
                    variant="outlined"
                    label={
                      <Box sx={{ display: 'flex', gap: 0.5, alignItems: 'center' }}>
                        <span>Adotado por</span>
                        <Link
                          component="button"
                          variant="body2"
                          underline="hover"
                          onClick={() => navigate(`/adopters/${activeAdoption.adopterId}`)}
                        >
                          {activeAdoption.adopterName}
                        </Link>
                      </Box>
                    }
                  />
                  <Button
                    variant="outlined"
                    color="warning"
                    size="small"
                    startIcon={<UndoIcon />}
                    onClick={() => setReturningAdoption(activeAdoption)}
                  >
                    Registrar devolução
                  </Button>
                </>
              )}
            </Box>
            <Typography variant="body2" sx={{ fontWeight: 'bold' }} color="text.secondary">Data de nascimento</Typography>
            <Typography>
              {kitty.dob.precision === 'UNKNOWN'
                ? 'Desconhecida'
                : `${new Date(kitty.dob.date + 'T00:00:00').toLocaleDateString('pt-BR')}${kitty.dob.precision === 'APPROXIMATE' ? ' (aproximada)' : ''}`}
            </Typography>
            <Typography variant="body2" sx={{ fontWeight: 'bold' }} color="text.secondary">Pelagem</Typography>
            <Typography>{kitty.coat.type ?? '—'}</Typography>
          </Box>
        </Box>

        <Divider />

        <Tabs value={tab} onChange={(_, value) => setTab(value)} variant="scrollable" scrollButtons="auto">
          <Tab label="Bio" />
          <Tab label="Personalidade" />
          <Tab label="Histórico médico" />
          <Tab label="Imagens" />
          {isAdmin && <Tab label="Adoções" />}
        </Tabs>

        <TabPanel value={tab} index={0}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <Box>
              <Typography variant="body2" sx={{ fontWeight: 'bold' }} color="text.secondary">Notas de entrada</Typography>
              <Typography>{kitty.intakeNotes || '—'}</Typography>
            </Box>
            <Box>
              <Typography variant="body2" sx={{ fontWeight: 'bold' }} color="text.secondary">Temperamento</Typography>
              <Typography>{kitty.temperament || '—'}</Typography>
            </Box>
            <Box>
              <Typography variant="body2" sx={{ fontWeight: 'bold' }} color="text.secondary">Observações</Typography>
              <Typography>{kitty.observations || '—'}</Typography>
            </Box>
          </Box>
        </TabPanel>

        <TabPanel value={tab} index={1}>
          <Box sx={{ display: 'flex', justifyContent: 'center', padding: 5 }}>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
                columnGap: 4,
                rowGap: 2
              }}
            >
              <TraitScale icon={FavoriteIcon} label="Carinho" value={personality.affection} onChange={(v) => handleTraitChange('affection', v)} />
              <TraitScale icon={BoltIcon} label="Energia" value={personality.energy} onChange={(v) => handleTraitChange('energy', v)} />
              <TraitScale icon={QuestionMarkIcon} label="Curiosidade" value={personality.curiosity} onChange={(v) => handleTraitChange('curiosity', v)} />
              <TraitScale icon={TheaterComedyIcon} label="Timidez" value={personality.shyness} onChange={(v) => handleTraitChange('shyness', v)} />
              <TraitScale icon={SnoozeIcon} label="Soninho" value={personality.sleepiness} onChange={(v) => handleTraitChange('sleepiness', v)} />
              <TraitScale icon={ReportProblemIcon} label="Medo" value={personality.fear} onChange={(v) => handleTraitChange('fear', v)} />
            </Box>
          </Box>
        </TabPanel>

        <TabPanel value={tab} index={2}>
          <ClinicalHistoryTab kittyId={kitty.id} />
        </TabPanel>

        <TabPanel value={tab} index={3}>
          <ImageList variant="masonry" cols={4} gap={8} sx={{ maxWidth: 600 }}>
            <ImageListItem>
              <Box
                component="label"
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  aspectRatio: '1 / 1',
                  borderRadius: 1,
                  border: '2px dashed',
                  borderColor: 'divider',
                  cursor: 'pointer',
                  color: 'text.secondary',
                  '&:hover': { borderColor: 'primary.main', color: 'primary.main' },
                }}
              >
                {galleryUploading ? <CircularProgress size={28} /> : <AddIcon fontSize="large" />}
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  hidden
                  disabled={galleryUploading}
                  onChange={handleGalleryImagesChange}
                />
              </Box>
            </ImageListItem>

            {kitty.images.map((src) => (
              <ImageListItem
                key={src}
                onClick={() => setLightboxSrc(src)}
                sx={{
                  cursor: 'pointer',
                  position: 'relative',
                  '&:hover .image-delete-btn': { opacity: 1 },
                }}
              >
                <img src={src} alt={kitty.name} loading="lazy" style={{ borderRadius: 4, display: 'block', width: '100%' }} />
                <Tooltip title="Excluir imagem">
                  <IconButton
                    size="small"
                    className="image-delete-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPendingDeleteImage(src);
                    }}
                    sx={{
                      position: 'absolute',
                      top: 4,
                      right: 4,
                      bgcolor: 'rgba(0,0,0,0.55)',
                      color: '#fff',
                      opacity: { xs: 1, sm: 0 },
                      transition: 'opacity 0.2s',
                      '&:hover': { bgcolor: 'rgba(0,0,0,0.8)' },
                    }}
                  >
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </ImageListItem>
            ))}
          </ImageList>

          <Modal open={!!lightboxSrc} onClose={() => setLightboxSrc(null)}>
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '100%',
                height: '100%',
                outline: 'none',
              }}
              onClick={() => setLightboxSrc(null)}
            >
              <img
                src={lightboxSrc ?? undefined}
                alt={kitty.name}
                style={{ maxWidth: '90vw', maxHeight: '90vh', borderRadius: 8 }}
                onClick={(e) => e.stopPropagation()}
              />
            </Box>
          </Modal>
        </TabPanel>

        {isAdmin && (
          <TabPanel value={tab} index={4}>
            <KittyAdoptionsTab
              kittyId={kitty.id}
              refreshKey={adoptionRefreshKey}
              onReturn={setReturningAdoption}
            />
          </TabPanel>
        )}
      </Paper>

      <KittyFormDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onSubmit={handleEditSubmit}
        kitty={kitty}
        isSubmitting={isSubmitting}
      />

      <ConfirmDialog
        open={!!pendingDeleteImage}
        title="Excluir imagem"
        message="Deseja realmente excluir esta imagem da galeria? Essa ação é irreversível."
        confirmLabel="Excluir"
        onConfirm={handleDeleteImage}
        onCancel={() => setPendingDeleteImage(null)}
      />

      {isAdmin && (
        <>
          <AdoptionFormDialog
            open={adoptionDialogOpen}
            onClose={() => setAdoptionDialogOpen(false)}
            onSubmit={handleAdoptionSubmit}
            fixedKitty={{ id: kitty.id, name: kitty.name, status: kitty.status }}
            isSubmitting={adoptionSubmitting}
          />

          <ReturnAdoptionDialog
            open={!!returningAdoption}
            onClose={() => setReturningAdoption(null)}
            onSubmit={handleReturnSubmit}
            adoption={returningAdoption}
            isSubmitting={adoptionSubmitting}
          />
        </>
      )}
    </Box>
  );
}