import express, { NextFunction, Request, Response } from "express";
import cors from "cors";
import { ambiente } from "./configuracao/ambiente";
import { rotas } from "./rotas";
import { ErroDeNegocio } from "./utilitarios/erro-de-negocio";

export const aplicacao = express();

aplicacao.use(cors({ origin: ambiente.urlFront }));
aplicacao.use(express.json());

aplicacao.use("/api", rotas);

// Qualquer erro não tratado cai aqui (no Express 5, erros de funções async também)
aplicacao.use((erro: Error, _req: Request, res: Response, _next: NextFunction) => {
  // Erros "esperados": dado inválido, não encontrado, conflito...
  if (erro instanceof ErroDeNegocio) {
    return res.status(erro.status).json({ mensagem: erro.message });
  }

  // JSON mal formado no corpo da requisição
  if ((erro as { type?: string }).type === "entity.parse.failed") {
    return res.status(400).json({ mensagem: "JSON inválido no corpo da requisição." });
  }

  console.error(erro);
  return res.status(500).json({ mensagem: "Erro interno do servidor." });
});
