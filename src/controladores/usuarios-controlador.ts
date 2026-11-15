import { Request, Response } from "express";
import bcrypt from "bcrypt";
import { FonteDeDados } from "../configuracao/fonte-de-dados";
import { Perfil, Usuario } from "../entidades";
import { somenteDigitos } from "../utilitarios/cpf";
import { ErroDeNegocio } from "../utilitarios/erro-de-negocio";
import { emailValido, idDaRota, texto } from "../utilitarios/validacao";

const repositorio = () => FonteDeDados.getRepository(Usuario);

// Nunca devolvemos o hash da senha
function publico(u: Usuario) {
  return { id: u.id, nome: u.nome, email: u.email, cpf: u.cpf, perfil: u.perfil, ativo: u.ativo };
}

// GET /api/usuarios
export async function listarUsuarios(_req: Request, res: Response) {
  const usuarios = await repositorio().find({ order: { nome: "ASC" } });
  res.json(usuarios.map(publico));
}

// POST /api/usuarios   { nome, email, cpf, senha, perfil }   (RF01)
export async function criarUsuario(req: Request, res: Response) {
  const nome = texto(req.body?.nome);
  const email = texto(req.body?.email).toLowerCase();
  const cpf = somenteDigitos(req.body?.cpf);
  const senha = String(req.body?.senha ?? "");
  const perfil = req.body?.perfil;

  if (nome.length < 3) throw new ErroDeNegocio(400, "Informe o nome.");
  if (!emailValido(email)) throw new ErroDeNegocio(400, "E-mail inválido.");
  if (cpf.length !== 11) throw new ErroDeNegocio(400, "O CPF deve ter 11 números.");
  if (senha.length < 8) throw new ErroDeNegocio(400, "A senha deve ter pelo menos 8 caracteres.");
  if (!Object.values(Perfil).includes(perfil)) {
    throw new ErroDeNegocio(400, "O perfil deve ser ATENDENTE ou CHEFE.");
  }

  if (await repositorio().existsBy({ cpf })) {
    throw new ErroDeNegocio(409, "Já existe um usuário com este CPF.");
  }
  if (await repositorio().existsBy({ email })) {
    throw new ErroDeNegocio(409, "Já existe um usuário com este e-mail.");
  }

  const novo = await repositorio().save({
    nome,
    email,
    cpf,
    perfil,
    senhaHash: await bcrypt.hash(senha, 10), // RN07
  });

  res.status(201).json(publico(novo as Usuario));
}

// PUT /api/usuarios/:id   { nome?, email?, perfil?, senha? }   (RF05)
export async function editarUsuario(req: Request, res: Response) {
  const id = idDaRota(req);
  const usuario = await repositorio().findOneBy({ id });
  if (!usuario) throw new ErroDeNegocio(404, "Usuário não encontrado.");

  const { nome, email, perfil, senha } = req.body ?? {};

  if (nome !== undefined) {
    const novoNome = texto(nome);
    if (novoNome.length < 3) throw new ErroDeNegocio(400, "Informe o nome.");
    usuario.nome = novoNome;
  }

  if (email !== undefined) {
    const novoEmail = texto(email).toLowerCase();
    if (!emailValido(novoEmail)) throw new ErroDeNegocio(400, "E-mail inválido.");
    if (novoEmail !== usuario.email && (await repositorio().existsBy({ email: novoEmail }))) {
      throw new ErroDeNegocio(409, "Já existe um usuário com este e-mail.");
    }
    usuario.email = novoEmail;
  }

  if (perfil !== undefined) {
    if (!Object.values(Perfil).includes(perfil)) {
      throw new ErroDeNegocio(400, "O perfil deve ser ATENDENTE ou CHEFE.");
    }
    if (id === req.usuario!.id && perfil !== Perfil.CHEFE) {
      throw new ErroDeNegocio(400, "Você não pode tirar o seu próprio perfil de chefe.");
    }
    usuario.perfil = perfil;
  }

  if (senha !== undefined && senha !== "") {
    if (String(senha).length < 8) {
      throw new ErroDeNegocio(400, "A senha deve ter pelo menos 8 caracteres.");
    }
    usuario.senhaHash = await bcrypt.hash(String(senha), 10);
  }

  res.json(publico(await repositorio().save(usuario)));
}

// DELETE /api/usuarios/:id   (RF06)
// Não apagamos a linha: o usuário é desativado, para não perder o histórico e os logs dele.
export async function desativarUsuario(req: Request, res: Response) {
  const id = idDaRota(req);
  if (id === req.usuario!.id) {
    throw new ErroDeNegocio(400, "Você não pode desativar o seu próprio usuário.");
  }

  const usuario = await repositorio().findOneBy({ id });
  if (!usuario) throw new ErroDeNegocio(404, "Usuário não encontrado.");

  await repositorio().update(id, { ativo: false });
  res.status(204).send();
}
