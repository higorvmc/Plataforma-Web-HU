import { Router } from "express";
import {
  cancelarConsulta,
  confirmarConsulta,
  criarConsulta,
  historicoDaConsulta,
  listarConsultas,
} from "../controladores/consultas-controlador";

export const consultasRotas = Router();

consultasRotas.get("/", listarConsultas);
consultasRotas.post("/", criarConsulta);
consultasRotas.patch("/:id/confirmar", confirmarConsulta);
consultasRotas.patch("/:id/cancelar", cancelarConsulta);
consultasRotas.get("/:id/historico", historicoDaConsulta);
