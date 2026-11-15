import { Router } from "express";
import {
  assumirAtendimento,
  encerrarAtendimento,
  listarAtendimentos,
} from "../controladores/atendimentos-controlador";

export const atendimentosRotas = Router();

atendimentosRotas.get("/", listarAtendimentos);
atendimentosRotas.patch("/:id/assumir", assumirAtendimento);
atendimentosRotas.patch("/:id/encerrar", encerrarAtendimento);
