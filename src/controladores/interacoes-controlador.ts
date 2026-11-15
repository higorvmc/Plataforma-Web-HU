import { Request, Response } from "express";
import { Like } from "typeorm";
import { FonteDeDados } from "../configuracao/fonte-de-dados";
import { InteracaoDoChatbot } from "../entidades";
import { somenteDigitos } from "../utilitarios/cpf";

// GET /api/interacoes?telefone=5567...&limite=100   (RF19 — só chefe)
export async function listarInteracoes(req: Request, res: Response) {
  const telefone = somenteDigitos(req.query.telefone);
  const limite = Math.min(Number(req.query.limite) || 100, 500);

  res.json(
    await FonteDeDados.getRepository(InteracaoDoChatbot).find({
      where: telefone ? { telefone: Like(`%${telefone}%`) } : {},
      relations: { paciente: true },
      order: { criadoEm: "DESC" },
      take: limite,
    }),
  );
}
