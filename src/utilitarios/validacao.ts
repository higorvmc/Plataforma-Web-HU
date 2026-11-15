import { Request } from "express";
import { ErroDeNegocio } from "./erro-de-negocio";

// Número inteiro maior que zero, ou null se não for
export function inteiroPositivo(valor: unknown): number | null {
  const n = Number(valor);
  return Number.isInteger(n) && n > 0 ? n : null;
}

// Texto sem espaços sobrando nas pontas
export function texto(valor: unknown): string {
  return String(valor ?? "").trim();
}

export function emailValido(valor: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor);
}

// Lê o :id da rota ou dá erro 400
export function idDaRota(req: Request): number {
  const id = inteiroPositivo(req.params.id);
  if (!id) throw new ErroDeNegocio(400, "Identificador inválido.");
  return id;
}
