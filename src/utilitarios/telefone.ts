import { somenteDigitos } from "./cpf";

// Compara só os 8 últimos dígitos: ignora o DDI (55), o DDD e o "9" extra dos celulares.
export function mesmoTelefone(a: string, b: string): boolean {
  const x = somenteDigitos(a).slice(-8);
  const y = somenteDigitos(b).slice(-8);
  return x.length === 8 && x === y;
}

// O WhatsApp precisa do número com DDI. Se vier só com DDD, acrescenta o 55 do Brasil.
export function telefoneParaWhatsapp(telefone: string): string {
  const digitos = somenteDigitos(telefone);
  return digitos.length <= 11 ? `55${digitos}` : digitos;
}
