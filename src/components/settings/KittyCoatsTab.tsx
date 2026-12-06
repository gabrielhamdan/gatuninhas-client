import { Paper } from '@mui/material';
import {
  createKittyCoat,
  deleteKittyCoat,
  listKittyCoats,
  updateKittyCoat,
} from '../../api/kittyCoat';
import type { KittyCoat } from '../../api/kittyCoat';
import { LookupCrudTab } from './LookupCrudTab';

interface CoatItem {
  id: number;
  name: string;
}

const toItem = (coat: KittyCoat): CoatItem => ({ id: coat.id, name: coat.type });

export function KittyCoatsTab() {
  return (
    <Paper variant="outlined" sx={{ p: 3 }}>
      <LookupCrudTab<CoatItem>
        title="Pelagens"
        itemLabel="pelagem"
        list={async () => (await listKittyCoats()).map(toItem)}
        create={async (name) => toItem(await createKittyCoat(name))}
        update={async (id, name) => toItem(await updateKittyCoat(id, name))}
        remove={deleteKittyCoat}
      />
    </Paper>
  );
}