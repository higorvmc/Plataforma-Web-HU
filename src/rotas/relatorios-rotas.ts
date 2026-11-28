import { Router } from "express";
import { consultasEmCsv, resumoDoPeriodo, resumoEmCsv } from "../controladores/relatorios-controlador";

// O acesso só do chefe é aplicado em rotas/index.ts
export const relatoriosRotas = Router();

relatoriosRotas.get("/resumo", resumoDoPeriodo);
relatoriosRotas.get("/resumo.csv", resumoEmCsv);
relatoriosRotas.get("/consultas.csv", consultasEmCsv);
