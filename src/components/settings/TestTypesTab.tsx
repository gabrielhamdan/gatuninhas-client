import { Paper } from '@mui/material';
import { createTestType, deleteTestType, listTestTypes, updateTestType } from '../../api/testType';
import { LookupCrudTab } from './LookupCrudTab';

export function TestTypesTab() {
  return (
    <Paper variant="outlined" sx={{ p: 3 }}>
      <LookupCrudTab
        title="Tipos de exame"
        itemLabel="tipo de exame"
        list={listTestTypes}
        create={createTestType}
        update={updateTestType}
        remove={deleteTestType}
      />
    </Paper>
  );
}