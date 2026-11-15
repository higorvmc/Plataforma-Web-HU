import { Request, Response } from "express";
import { FindOptionsWhere, In } from "typeorm";
import { FonteDeDados } from "../configuracao/fonte-de-dados";
import { Atendimento, StatusAtendimento } from "../entidades";
import { registrarHistorico } from "../servicos/historico-servico";
import { ErroDeNegocio } from "../utilitarios/erro-de-negocio";
import { idDaRota, texto } from "../utilitarios/validacao";

const repositorio = () => FonteDeDados.getRepository(Atendimento);

// Do atendente devolvemos só id e nome (sem e-mail nem CPF)
function publico(a: Atendimento) {
  return { ...a, atendente: a.atendente ? { id: a.atendente.id, nome: a.atendente.nome } : null };
}

// GET /api/atendimentos?status=ATIVOS | ABERTO | EM_ANDAMENTO | ENCERRADO   (RF18)
// ATIVOS = abertos + em andamento
export async function listarAtendimentos(req: Request, res: Response) {
  const where: FindOptionsWhere<Atendimento> = {};

  const status = texto(req.query.status).toUpperCase();
  if (status === "ATIVOS") {
    where.status = In([StatusAtendimento.ABERTO, StatusAtendimento.EM_ANDAMENTO]);
  } else if (status) {
    if (!Object.values(StatusAtendimento).includes(status as StatusAtendimento)) {
      throw new ErroDeNegocio(400, "Status inválido.");
    }
    where.status = status as StatusAtendimento;
  }

  const lista = await repositorio().find({
    where,
    relations: { paciente: true, atendente: true },
    order: { criadoEm: "DESC" },
    take: 200,
  });

  res.json(lista.map(publico));
}

// PATCH /api/atendimentos/:id/assumir
export async function assumirAtendimento(req: Request, res: Response) {
  const id = idDaRota(req);

  await FonteDeDados.transaction(async (m) => {
    const atendimento = await m.findOneBy(Atendimento, { id });
    if (!atendimento) throw new ErroDeNegocio(404, "Atendimento não encontrado.");
    if (atendimento.status !== StatusAtendimento.ABERTO) {
      throw new ErroDeNegocio(409, "Este atendimento já foi assumido ou encerrado.");
    }

    // Se dois atendentes clicarem ao mesmo tempo, só o primeiro consegue
    const resultado = await m.update(
      Atendimento,
      { id, status: StatusAtendimento.ABERTO },
      { status: StatusAtendimento.EM_ANDAMENTO, atendente: { id: req.usuario!.id } },
    );
    if (resultado.affected !== 1) {
      throw new ErroDeNegocio(409, "Este atendimento já foi assumido por outra pessoa.");
    }

    await registrarHistorico(m, { acao: "ATENDIMENTO_ASSUMIDO", atendimento, usuarioId: req.usuario!.id });
  });

  res.json(publico(await repositorio().findOneOrFail({ where: { id }, relations: { paciente: true, atendente: true } })));
}

// PATCH /api/atendimentos/:id/encerrar   { observacao? }
export async function encerrarAtendimento(req: Request, res: Response) {
  const id = idDaRota(req);
  const observacao = texto(req.body?.observacao) || null;

  await FonteDeDados.transaction(async (m) => {
    const atendimento = await m.findOne(Atendimento, { where: { id }, relations: { atendente: true } });
    if (!atendimento) throw new ErroDeNegocio(404, "Atendimento não encontrado.");
    if (atendimento.status === StatusAtendimento.ENCERRADO) {
      throw new ErroDeNegocio(409, "Este atendimento já foi encerrado.");
    }

    await m.update(Atendimento, id, {
      status: StatusAtendimento.ENCERRADO,
      encerradoEm: new Date(),
      // Se ninguém tinha assumido, quem encerra fica como responsável
      atendente: { id: atendimento.atendente?.id ?? req.usuario!.id },
    });

    await registrarHistorico(m, {
      acao: "ATENDIMENTO_ENCERRADO",
      detalhes: observacao,
      atendimento,
      usuarioId: req.usuario!.id,
    });
  });

  res.json(publico(await repositorio().findOneOrFail({ where: { id }, relations: { paciente: true, atendente: true } })));
}
