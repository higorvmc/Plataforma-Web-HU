import { NextFunction, Request, Response } from "express";
import { Perfil } from "../entidades";

// RF13: limita uma rota a certos perfis. Exemplo: exigirPerfil(Perfil.CHEFE)
export function exigirPerfil(...perfisPermitidos: Perfil[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.usuario || !perfisPermitidos.includes(req.usuario.perfil)) {
      return res.status(403).json({ mensagem: "Você não tem permissão para isso." });
    }
    next();
  };
}
