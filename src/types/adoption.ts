export interface Adoption {
  id: string;
  kittyId: string;
  kittyName: string;
  adopterId: string;
  adopterName: string;
  adoptionDate: string;
  returnDate: string | null;
  returnReason: string | null;
}
