import { Router } from "express";
import {
  criarPaciente,
  editarPaciente,
  excluirPaciente,
  listarPacientes,
  obterPaciente,
} from "../controladores/pacientes-controlador";

export const pacientesRotas = Router();

pacientesRotas.get("/", listarPacientes);
pacientesRotas.get("/:cpf", obterPaciente);
pacientesRotas.post("/", criarPaciente);
pacientesRotas.put("/:cpf", editarPaciente);
pacientesRotas.delete("/:cpf", excluirPaciente);
