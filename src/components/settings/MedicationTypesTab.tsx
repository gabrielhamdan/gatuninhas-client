import { Paper } from '@mui/material';
import {
  createMedicationType,
  deleteMedicationType,
  listMedicationTypes,
  updateMedicationType,
} from '../../api/medicationType';
import { LookupCrudTab } from './LookupCrudTab';

export function MedicationTypesTab() {
  return (
    <Paper variant="outlined" sx={{ p: 3 }}>
      <LookupCrudTab
        title="Tipos de medicamento"
        itemLabel="tipo de medicamento"
        list={listMedicationTypes}
        create={createMedicationType}
        update={updateMedicationType}
        remove={deleteMedicationType}
      />
    </Paper>
  );
}