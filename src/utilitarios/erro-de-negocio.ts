// Erro "esperado" (dado inválido, não encontrado, conflito...).
// O tratador de erros em aplicacao.ts transforma isso numa resposta com o status certo.
export class ErroDeNegocio extends Error {
  constructor(
    public status: number,
    mensagem: string,
  ) {
    super(mensagem);
  }
}
