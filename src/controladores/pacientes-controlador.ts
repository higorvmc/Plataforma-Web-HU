import { Request, Response } from "express";
import { FonteDeDados } from "../configuracao/fonte-de-dados";
import { Atendimento, Consulta, InteracaoDoChatbot, Paciente, Pedido } from "../entidades";
import { somenteDigitos } from "../utilitarios/cpf";
import { ErroDeNegocio } from "../utilitarios/erro-de-negocio";
import { texto } from "../utilitarios/validacao";

const repositorio = () => FonteDeDados.getRepository(Paciente);

// GET /api/pacientes?busca=maria   (RF12: filtra por nome ou CPF)
export async function listarPacientes(req: Request, res: Response) {
  const busca = texto(req.query.busca);
  const limite = Math.min(Number(req.query.limite) || 50, 200);

  const consulta = repositorio().createQueryBuilder("p").orderBy("p.nome", "ASC").take(limite);

  if (busca) {
    consulta.where("p.nome LIKE :nome", { nome: `%${busca}%` });
    const digitos = somenteDigitos(busca);
    if (digitos) consulta.orWhere("p.cpf LIKE :cpf", { cpf: `%${digitos}%` });
  }

  res.json(await consulta.getMany());
}

// GET /api/pacientes/:cpf
export async function obterPaciente(req: Request, res: Response) {
  const paciente = await repositorio().findOneBy({ cpf: somenteDigitos(req.params.cpf) });
  if (!paciente) throw new ErroDeNegocio(404, "Paciente não encontrado.");
  res.json(paciente);
}

// POST /api/pacientes   { cpf, nome, telefone }   (RF04)
export async function criarPaciente(req: Request, res: Response) {
  const cpf = somenteDigitos(req.body?.cpf);
  const nome = texto(req.body?.nome);
  const telefone = somenteDigitos(req.body?.telefone);

  if (cpf.length !== 11) throw new ErroDeNegocio(400, "O CPF deve ter 11 números.");
  if (nome.length < 3) throw new ErroDeNegocio(400, "Informe o nome do paciente.");
  if (telefone.length < 10 || telefone.length > 13) {
    throw new ErroDeNegocio(400, "Informe o telefone com DDD (e DDI, se tiver).");
  }

  // RN02: CPF único
  if (await repositorio().existsBy({ cpf })) {
    throw new ErroDeNegocio(409, "Já existe um paciente com este CPF.");
  }

  const novo = await repositorio().save({ cpf, nome, telefone });
  res.status(201).json(novo);
}

// PUT /api/pacientes/:cpf   { nome?, telefone? }   (RF05) — o CPF não muda
export async function editarPaciente(req: Request, res: Response) {
  const paciente = await repositorio().findOneBy({ cpf: somenteDigitos(req.params.cpf) });
  if (!paciente) throw new ErroDeNegocio(404, "Paciente não encontrado.");

  if (req.body?.nome !== undefined) {
    const nome = texto(req.body.nome);
    if (nome.length < 3) throw new ErroDeNegocio(400, "Informe o nome do paciente.");
    paciente.nome = nome;
  }

  if (req.body?.telefone !== undefined) {
    const telefone = somenteDigitos(req.body.telefone);
    if (telefone.length < 10 || telefone.length > 13) {
      throw new ErroDeNegocio(400, "Informe o telefone com DDD (e DDI, se tiver).");
    }
    paciente.telefone = telefone;
  }

  res.json(await repositorio().save(paciente));
}

// DELETE /api/pacientes/:cpf   (RN03: só administradores — aqui, todo usuário logado é)
export async function excluirPaciente(req: Request, res: Response) {
  const cpf = somenteDigitos(req.params.cpf);
  const paciente = await repositorio().findOneBy({ cpf });
  if (!paciente) throw new ErroDeNegocio(404, "Paciente não encontrado.");

  // Não apaga quem tem histórico ligado a ele
  let vinculos = 0;
  for (const entidade of [Consulta, Pedido, Atendimento, InteracaoDoChatbot]) {
    vinculos += await FonteDeDados.getRepository(entidade).count({
      where: { paciente: { cpf } },
    });
  }
  if (vinculos > 0) {
    throw new ErroDeNegocio(
      409,
      "Este paciente tem consultas, pedidos ou atendimentos registrados e não pode ser excluído.",
    );
  }

  await repositorio().delete({ cpf });
  res.status(204).send();
}
