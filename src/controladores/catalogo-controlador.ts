import { Request, Response } from "express";
import { FonteDeDados } from "../configuracao/fonte-de-dados";
import { Especialidade, Medico } from "../entidades";
import { ErroDeNegocio } from "../utilitarios/erro-de-negocio";
import { inteiroPositivo, texto } from "../utilitarios/validacao";

// GET /api/catalogo/especialidades
export async function listarEspecialidades(_req: Request, res: Response) {
  res.json(await FonteDeDados.getRepository(Especialidade).find({ order: { nome: "ASC" } }));
}

// GET /api/catalogo/medicos?especialidadeId=1
export async function listarMedicos(req: Request, res: Response) {
  const especialidadeId = inteiroPositivo(req.query.especialidadeId);

  res.json(
    await FonteDeDados.getRepository(Medico).find({
      where: especialidadeId ? { especialidade: { id: especialidadeId } } : {},
      relations: { especialidade: true },
      order: { nome: "ASC" },
    }),
  );
}

// POST /api/catalogo/especialidades   { nome }   (só chefe)
export async function criarEspecialidade(req: Request, res: Response) {
  const nome = texto(req.body?.nome);
  if (nome.length < 3) throw new ErroDeNegocio(400, "Informe o nome da especialidade.");

  const repositorio = FonteDeDados.getRepository(Especialidade);
  if (await repositorio.existsBy({ nome })) {
    throw new ErroDeNegocio(409, "Esta especialidade já existe.");
  }

  res.status(201).json(await repositorio.save({ nome }));
}

// POST /api/catalogo/medicos   { nome, especialidadeId }   (só chefe)
export async function criarMedico(req: Request, res: Response) {
  const nome = texto(req.body?.nome);
  const especialidadeId = inteiroPositivo(req.body?.especialidadeId);

  if (nome.length < 3) throw new ErroDeNegocio(400, "Informe o nome do médico.");
  if (!especialidadeId) throw new ErroDeNegocio(400, "Informe a especialidade.");

  const especialidade = await FonteDeDados.getRepository(Especialidade).findOneBy({
    id: especialidadeId,
  });
  if (!especialidade) throw new ErroDeNegocio(404, "Especialidade não encontrada.");

  res.status(201).json(await FonteDeDados.getRepository(Medico).save({ nome, especialidade }));
}
