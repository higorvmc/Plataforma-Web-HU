import { createHash, randomBytes } from "crypto";
import { Request, Response } from "express";
import { IsNull, MoreThan } from "typeorm";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { ambiente } from "../configuracao/ambiente";
import { FonteDeDados } from "../configuracao/fonte-de-dados";
import { LogDeAcesso, RedefinicaoDeSenha, Usuario } from "../entidades";
import { enviarEmail } from "../servicos/email-servico";
import { somenteDigitos } from "../utilitarios/cpf";
import { ErroDeNegocio } from "../utilitarios/erro-de-negocio";

// POST /api/autenticacao/entrar  { cpf, senha }
export async function entrar(req: Request, res: Response) {
  const cpf = somenteDigitos(req.body?.cpf);
  const senha = String(req.body?.senha ?? "");

  if (cpf.length !== 11 || !senha) {
    return res.status(400).json({ mensagem: "Informe o CPF (11 números) e a senha." });
  }

  // addSelect porque senhaHash fica escondido por padrão
  const usuario = await FonteDeDados.getRepository(Usuario)
    .createQueryBuilder("u")
    .addSelect("u.senhaHash")
    .where("u.cpf = :cpf", { cpf })
    .getOne();

  const senhaCorreta = usuario ? await bcrypt.compare(senha, usuario.senhaHash) : false;

  // Mesma mensagem para CPF inexistente e senha errada (não revela qual foi)
  if (!usuario || !usuario.ativo || !senhaCorreta) {
    return res.status(401).json({ mensagem: "CPF ou senha incorretos." });
  }

  // RF15: registra o acesso
  await FonteDeDados.getRepository(LogDeAcesso).save({
    usuario,
    ip: req.ip ?? null,
  });

  const token = jwt.sign({ id: usuario.id, perfil: usuario.perfil }, ambiente.jwtSegredo, {
    expiresIn: "8h",
  });

  return res.json({
    token,
    usuario: { id: usuario.id, nome: usuario.nome, perfil: usuario.perfil },
  });
}

// GET /api/autenticacao/eu  (precisa estar logado)
export async function eu(req: Request, res: Response) {
  const usuario = await FonteDeDados.getRepository(Usuario).findOneBy({ id: req.usuario!.id });

  if (!usuario || !usuario.ativo) {
    return res.status(401).json({ mensagem: "Usuário não encontrado." });
  }

  return res.json({ id: usuario.id, nome: usuario.nome, perfil: usuario.perfil });
}

// ---------------------------------------------------------------------------
// RF03 — Recuperar senha (link enviado por e-mail)
// ---------------------------------------------------------------------------

const VALIDADE_MINUTOS = 30;

// Guardamos só o hash do token; o token de verdade vai apenas no e-mail
function hashDoToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

// POST /api/autenticacao/esqueci-senha   { cpf }
// A resposta é sempre a mesma, exista o CPF ou não, para ninguém descobrir quem é usuário.
export async function esqueciSenha(req: Request, res: Response) {
  const cpf = somenteDigitos(req.body?.cpf);
  if (cpf.length !== 11) throw new ErroDeNegocio(400, "Informe o CPF (11 números).");

  const usuario = await FonteDeDados.getRepository(Usuario).findOneBy({ cpf });

  if (usuario && usuario.ativo) {
    const repositorio = FonteDeDados.getRepository(RedefinicaoDeSenha);

    // No máximo um pedido por minuto para o mesmo usuário (evita encher a caixa de e-mail)
    const recente = await repositorio.findOne({
      where: { usuario: { id: usuario.id }, criadoEm: MoreThan(new Date(Date.now() - 60_000)) },
    });

    if (!recente) {
      const token = randomBytes(32).toString("hex");

      // Links anteriores ainda não usados deixam de valer
      await repositorio
        .createQueryBuilder()
        .update()
        .set({ usadoEm: new Date() })
        .where("usuarioId = :id AND usadoEm IS NULL", { id: usuario.id })
        .execute();

      await repositorio.save({
        usuario,
        tokenHash: hashDoToken(token),
        expiraEm: new Date(Date.now() + VALIDADE_MINUTOS * 60_000),
      });

      const link = `${ambiente.urlFront}/redefinir-senha?token=${token}`;

      try {
        await enviarEmail(
          usuario.email,
          "Redefinição de senha — Agendamento de Retornos HU",
          `Olá, ${usuario.nome}.\n\nPara criar uma nova senha, abra o link abaixo (vale por ${VALIDADE_MINUTOS} minutos):\n${link}\n\nSe você não pediu isso, ignore este e-mail.`,
        );
      } catch (erro) {
        // Não mostramos o erro ao usuário (revelaria que o CPF existe)
        console.error("Falha ao enviar e-mail de redefinição:", erro);
      }
    }
  }

  res.json({
    mensagem: `Se o CPF estiver cadastrado, enviamos um link de redefinição para o e-mail do usuário. O link vale por ${VALIDADE_MINUTOS} minutos.`,
  });
}

// POST /api/autenticacao/redefinir-senha   { token, novaSenha }
export async function redefinirSenha(req: Request, res: Response) {
  const token = String(req.body?.token ?? "");
  const novaSenha = String(req.body?.novaSenha ?? "");

  if (!token) throw new ErroDeNegocio(400, "Link inválido.");
  if (novaSenha.length < 8) throw new ErroDeNegocio(400, "A senha deve ter pelo menos 8 caracteres.");

  const pedido = await FonteDeDados.getRepository(RedefinicaoDeSenha).findOne({
    where: { tokenHash: hashDoToken(token), usadoEm: IsNull(), expiraEm: MoreThan(new Date()) },
    relations: { usuario: true },
  });

  const mensagemInvalido = "Este link é inválido ou expirou. Peça um novo na tela de login.";
  if (!pedido || !pedido.usuario.ativo) throw new ErroDeNegocio(400, mensagemInvalido);

  const senhaHash = await bcrypt.hash(novaSenha, 10); // RN07

  await FonteDeDados.transaction(async (m) => {
    // Só um uso por link: se outra requisição usou antes, nada é alterado
    const resultado = await m
      .createQueryBuilder()
      .update(RedefinicaoDeSenha)
      .set({ usadoEm: new Date() })
      .where("id = :id AND usadoEm IS NULL", { id: pedido.id })
      .execute();
    if (resultado.affected !== 1) throw new ErroDeNegocio(400, mensagemInvalido);

    await m.update(Usuario, pedido.usuario.id, { senhaHash });
  });

  res.json({ mensagem: "Senha alterada. Entre com a nova senha." });
}
