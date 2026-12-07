import { useState } from 'react';
import { Box, Tab, Tabs, Typography } from '@mui/material';
import { ProfileTab } from '../components/settings/ProfileTab';
import { TestTypesTab } from '../components/settings/TestTypesTab';
import { MedicationTypesTab } from '../components/settings/MedicationTypesTab';
import { KittyCoatsTab } from '../components/settings/KittyCoatsTab';
import { MedicationsTab } from '../components/settings/MedicationsTab';

export function SettingsPage() {
  const [tab, setTab] = useState(0);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Typography variant="h5">Configurações</Typography>

      <Tabs value={tab} onChange={(_, value) => setTab(value)} variant="scrollable" scrollButtons="auto">
        <Tab label="Perfil" />
        <Tab label="Tipos de exame" />
        <Tab label="Tipos de medicamento" />
        <Tab label="Medicações" />
        <Tab label="Pelagens" />
      </Tabs>

      {tab === 0 && <ProfileTab />}
      {tab === 1 && <TestTypesTab />}
      {tab === 2 && <MedicationTypesTab />}
      {tab === 3 && <MedicationsTab />}
      {tab === 4 && <KittyCoatsTab />}
    </Box>
  );
}