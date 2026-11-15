import { timingSafeEqual } from "crypto";
import { NextFunction, Request, Response } from "express";
import { ambiente } from "../configuracao/ambiente";

// Protege as rotas /api/bot: só o chatbot, que conhece a chave, pode usá-las.
// O chatbot manda a chave no cabeçalho "x-chave-api".
export function exigirChaveDoChatbot(req: Request, res: Response, next: NextFunction) {
  const esperada = ambiente.chaveApiChatbot;

  // Sem chave configurada no .env, a integração fica desligada
  if (!esperada) {
    return res.status(503).json({ mensagem: "Integração com o chatbot não configurada." });
  }

  const recebida = Buffer.from(String(req.headers["x-chave-api"] ?? ""));
  const correta = Buffer.from(esperada);

  if (recebida.length !== correta.length || !timingSafeEqual(recebida, correta)) {
    return res.status(401).json({ mensagem: "Chave inválida." });
  }

  next();
}
