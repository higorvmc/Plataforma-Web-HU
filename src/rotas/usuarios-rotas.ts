import { Router } from "express";
import {
  criarUsuario,
  desativarUsuario,
  editarUsuario,
  listarUsuarios,
} from "../controladores/usuarios-controlador";

// O acesso só do chefe é aplicado em rotas/index.ts
export const usuariosRotas = Router();

usuariosRotas.get("/", listarUsuarios);
usuariosRotas.post("/", criarUsuario);
usuariosRotas.put("/:id", editarUsuario);
usuariosRotas.delete("/:id", desativarUsuario);
