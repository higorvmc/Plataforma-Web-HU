import { Router } from "express";
import { entrar, esqueciSenha, eu, redefinirSenha } from "../controladores/autenticacao-controlador";
import { exigirAutenticacao } from "../middlewares/autenticacao";

export const autenticacaoRotas = Router();

// Públicas
autenticacaoRotas.post("/entrar", entrar);
autenticacaoRotas.post("/esqueci-senha", esqueciSenha); // RF03
autenticacaoRotas.post("/redefinir-senha", redefinirSenha); // RF03

// Precisa estar logado
autenticacaoRotas.get("/eu", exigirAutenticacao, eu);
