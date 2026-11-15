import { Router } from "express";
import {
  criarEspecialidade,
  criarMedico,
  listarEspecialidades,
  listarMedicos,
} from "../controladores/catalogo-controlador";
import { exigirPerfil } from "../middlewares/exigir-perfil";
import { Perfil } from "../entidades";

export const catalogoRotas = Router();

// Qualquer usuário logado pode consultar
catalogoRotas.get("/especialidades", listarEspecialidades);
catalogoRotas.get("/medicos", listarMedicos);

// Só o chefe cadastra
catalogoRotas.post("/especialidades", exigirPerfil(Perfil.CHEFE), criarEspecialidade);
catalogoRotas.post("/medicos", exigirPerfil(Perfil.CHEFE), criarMedico);
