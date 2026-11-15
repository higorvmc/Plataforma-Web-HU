import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { ambiente } from "../configuracao/ambiente";
import { Perfil } from "../entidades";

export interface UsuarioAutenticado {
  id: number;
  perfil: Perfil;
}

// Permite usar req.usuario nas rotas protegidas
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      usuario?: UsuarioAutenticado;
    }
  }
}

// RN01: só entra quem estiver autenticado
export function exigirAutenticacao(req: Request, res: Response, next: NextFunction) {
  const cabecalho = req.headers.authorization ?? "";
  const [tipo, token] = cabecalho.split(" ");

  if (tipo !== "Bearer" || !token) {
    return res.status(401).json({ mensagem: "Faça login para continuar." });
  }

  try {
    const dados = jwt.verify(token, ambiente.jwtSegredo) as unknown as UsuarioAutenticado;
    req.usuario = { id: dados.id, perfil: dados.perfil };
    next();
  } catch {
    return res.status(401).json({ mensagem: "Sessão inválida ou expirada. Entre novamente." });
  }
}
