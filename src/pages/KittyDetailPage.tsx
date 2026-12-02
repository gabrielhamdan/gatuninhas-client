import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import {
  Box, Typography, Avatar, Paper, Chip, Tabs, Tab,
  ImageList, ImageListItem, CircularProgress, IconButton,
  Divider, Modal
} from '@mui/material';
import CameraAltIcon from '@mui/icons-material/CameraAlt';
import EditIcon from '@mui/icons-material/Edit';
import FavoriteIcon from '@mui/icons-material/Favorite';
import BoltIcon from '@mui/icons-material/Bolt';
import ReportProblemIcon from '@mui/icons-material/ReportProblem';
import TheaterComedyIcon from '@mui/icons-material/TheaterComedy';
import QuestionMarkIcon from '@mui/icons-material/QuestionMark';
import SnoozeIcon from '@mui/icons-material/Snooze';
import AddIcon from '@mui/icons-material/Add';
import { getKitty, updateKitty } from '../api/kitty';
import { KittyFormDialog } from '../components/KittyFormDialog';
import { TraitScale } from '../components/TraitScale';
import { kittySexLabels } from '../schemas/kittySchema';
import { notify } from '../lib/notify';
import { getErrorMessage } from '../lib/errors';
import type { Kitty, KittyPersonality } from '../types/kitty';
import type { KittyFormData } from '../schemas/kittySchema';
import { setKittyPersonality } from '../api/kitty';
import { ClinicalHistoryTab } from '../components/kitty/ClinicalHistoryTab';
import { kittyStatusColors, kittyStatusLabels } from '../schemas/kittyStatus';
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

export function KittyDetailPage() {
  const { id } = useParams<{ id: string }>();

  const [kitty, setKitty] = useState<Kitty | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState(0);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);
  const [personality, setPersonality] = useState<KittyPersonality>(defaultPersonality(''));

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

  const handleEditSubmit = async (data: KittyFormData) => {
    if (!kitty) return;
    setIsSubmitting(true);
    try {
      await updateKitty({
        id: kitty.id,
        name: data.name,
        sex: data.sex,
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

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    notify.warning('Troca de foto ainda não implementada.');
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
                opacity: 0,
                transition: 'opacity 0.2s',
              }}
            >
              <CameraAltIcon sx={{ color: '#fff', fontSize: 32 }} />
            </Box>
            <input type="file" accept="image/*" hidden onChange={handlePhotoChange} />
          </Box>

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
            <Typography variant="h4" sx={{ textTransform: 'uppercase', fontWeight: 700 }}>
              {kitty.name}
            </Typography>
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', my: 1 }}>
              <Chip label={kittySexLabels[kitty.sex]} />
              <Chip
                label={kittyStatusLabels[kitty.status as KittyStatus] ?? kitty.status}
                color={kittyStatusColors[kitty.status as KittyStatus] ?? 'default'}
              />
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
                <AddIcon fontSize="large" />
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={() => notify.warning('Envio de imagens ainda não implementado.')}
                />
              </Box>
            </ImageListItem>

            {kitty.images.map((src) => (
              <ImageListItem key={src} onClick={() => setLightboxSrc(src)} sx={{ cursor: 'pointer' }}>
                <img src={src} alt={kitty.name} loading="lazy" style={{ borderRadius: 4, display: 'block', width: '100%' }} />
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
      </Paper>

      <KittyFormDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onSubmit={handleEditSubmit}
        kitty={kitty}
        isSubmitting={isSubmitting}
      />
    </Box>
  );
}