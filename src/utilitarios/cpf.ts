// Deixa só os números ("123.456.789-00" vira "12345678900")
export function somenteDigitos(valor: unknown): string {
  return String(valor ?? "").replace(/\D/g, "");
}
