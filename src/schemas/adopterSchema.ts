import { z } from 'zod';
import { onlyDigits } from '../lib/formatters';

function isValidCpf(raw: string): boolean {
  const cpf = onlyDigits(raw);
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;

  const calcDigit = (length: number) => {
    let sum = 0;
    for (let i = 0; i < length; i++) {
      sum += Number(cpf[i]) * (length + 1 - i);
    }
    const mod = (sum * 10) % 11;
    return mod === 10 ? 0 : mod;
  };

  return calcDigit(9) === Number(cpf[9]) && calcDigit(10) === Number(cpf[10]);
}

const optionalTrimmed = (max: number, message: string) =>
  z
    .string()
    .trim()
    .max(max, message)
    .transform((v) => v || null);

export const adopterSchema = z.object({
  name: z.string().trim().min(1, 'Informe o nome').max(255, 'Máximo de 255 caracteres'),
  birthDate: z
    .string()
    .transform((v) => v.trim() || null)
    .refine((v) => !v || /^\d{4}-\d{2}-\d{2}$/.test(v), 'Data inválida')
    .refine((v) => {
      if (!v) return true;
      return v < new Date().toISOString().slice(0, 10);
    }, 'A data deve ser anterior a hoje'),
  phone: z.string().trim().min(1, 'Informe o telefone').max(20, 'Máximo de 20 caracteres'),
  address: z.string().trim().min(1, 'Informe o endereço').max(500, 'Máximo de 500 caracteres'),
  instagram: optionalTrimmed(100, 'Máximo de 100 caracteres'),
  cpf: z
    .string()
    .transform((v) => onlyDigits(v))
    .refine((v) => isValidCpf(v), 'CPF inválido'),
  email: z.string().trim().min(1, 'Informe o e-mail').email('E-mail inválido').max(255, 'Máximo de 255 caracteres'),
  profession: optionalTrimmed(100, 'Máximo de 100 caracteres'),
});

export type AdopterFormInput = z.input<typeof adopterSchema>;
export type AdopterFormData = z.output<typeof adopterSchema>;
