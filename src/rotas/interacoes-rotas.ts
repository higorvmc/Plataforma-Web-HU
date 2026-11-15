import { Router } from "express";
import { listarInteracoes } from "../controladores/interacoes-controlador";

// O acesso só do chefe é aplicado em rotas/index.ts
export const interacoesRotas = Router();

interacoesRotas.get("/", listarInteracoes);
