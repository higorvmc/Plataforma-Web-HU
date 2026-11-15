import "reflect-metadata";
import { ambiente } from "./configuracao/ambiente";
import { FonteDeDados } from "./configuracao/fonte-de-dados";
import { aplicacao } from "./aplicacao";

FonteDeDados.initialize()
  .then(() => {
    aplicacao.listen(ambiente.porta, () => {
      console.log(`Plataforma rodando em http://localhost:${ambiente.porta}`);
    });
  })
  .catch((erro) => {
    console.error("Não foi possível conectar ao banco:", erro);
    process.exit(1);
  });
