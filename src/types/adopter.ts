import type { Adoption } from './adoption';

export interface AdoptedKitty {
  id: string;
  name: string;
  adopted: boolean;
}

export interface Adopter {
  id: string;
  name: string;
  birthDate: string | null;
  phone: string;
  address: string;
  instagram: string | null;
  cpf: string;
  email: string;
  profession: string | null;
  kitties: AdoptedKitty[];
}

export type AdopterAdoption = Adoption;
