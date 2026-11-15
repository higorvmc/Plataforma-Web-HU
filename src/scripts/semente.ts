import "reflect-metadata";
import bcrypt from "bcrypt";
import { ambiente } from "../configuracao/ambiente"; // carrega o .env
import { FonteDeDados } from "../configuracao/fonte-de-dados";
import { Especialidade, Medico, Perfil, Usuario } from "../entidades";
import { somenteDigitos } from "../utilitarios/cpf";

function obrigatoria(nome: string): string {
  const valor = process.env[nome];
  if (!valor) throw new Error(`Falta ${nome} no arquivo .env`);
  return valor;
}

async function executar() {
  void ambiente;
  await FonteDeDados.initialize();

  // ---- Primeiro chefe (para conseguir entrar e cadastrar os outros) ----
  const usuarios = FonteDeDados.getRepository(Usuario);
  const cpfChefe = somenteDigitos(obrigatoria("SEMENTE_CHEFE_CPF"));

  if (await usuarios.findOneBy({ cpf: cpfChefe })) {
    console.log("Chefe já existe, nada a fazer.");
  } else {
    await usuarios.save({
      nome: obrigatoria("SEMENTE_CHEFE_NOME"),
      email: obrigatoria("SEMENTE_CHEFE_EMAIL"),
      cpf: cpfChefe,
      senhaHash: await bcrypt.hash(obrigatoria("SEMENTE_CHEFE_SENHA"), 10),
      perfil: Perfil.CHEFE,
    });
    console.log("Chefe criado.");
  }

  // ---- Especialidades e médicos de exemplo (dados fictícios) ----
  const especialidades = FonteDeDados.getRepository(Especialidade);
  const medicos = FonteDeDados.getRepository(Medico);

  if ((await especialidades.count()) === 0) {
    const exemplos: Array<[string, string]> = [
      ["Cardiologia", "Dr. Exemplo Cardio"],
      ["Ortopedia", "Dra. Exemplo Orto"],
      ["Clínica Médica", "Dr. Exemplo Clínico"],
    ];
    for (const [nomeEspecialidade, nomeMedico] of exemplos) {
      const especialidade = await especialidades.save({ nome: nomeEspecialidade });
      await medicos.save({ nome: nomeMedico, especialidade });
    }
    console.log("Especialidades e médicos de exemplo criados.");
  }

  await FonteDeDados.destroy();
}

executar().catch((erro) => {
  console.error(erro);
  process.exit(1);
});
