// Endereço do back-end
const URL_API = "http://localhost:3001/api";
const CHAVE_TOKEN = "token-hu";

export const guardarToken = (token: string) => localStorage.setItem(CHAVE_TOKEN, token);
export const lerToken = () => localStorage.getItem(CHAVE_TOKEN);
export const limparToken = () => localStorage.removeItem(CHAVE_TOKEN);

// Função única para falar com o back-end: já manda o token e trata os erros.
export async function api<T = unknown>(metodo: string, caminho: string, corpo?: unknown): Promise<T> {
  const token = lerToken();

  const resposta = await fetch(URL_API + caminho, {
    method: metodo,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });

  if (resposta.status === 204) return undefined as T;

  const dados = await resposta.json().catch(() => ({}));

  if (!resposta.ok) {
    // Sessão expirada: volta para o login
    if (resposta.status === 401 && caminho !== "/autenticacao/entrar") {
      limparToken();
      window.location.href = "/login";
    }
    throw new Error(dados.mensagem ?? "Erro inesperado. Tente novamente.");
  }

  return dados as T;
}

// Baixa um arquivo que exige login (um link comum não envia o token)
export async function baixarArquivo(caminho: string, nomeDoArquivo: string): Promise<void> {
  const token = lerToken();
  const resposta = await fetch(URL_API + caminho, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (!resposta.ok) {
    const dados = await resposta.json().catch(() => ({}));
    throw new Error(dados.mensagem ?? "Não foi possível baixar o arquivo.");
  }

  const endereco = URL.createObjectURL(await resposta.blob());
  const link = document.createElement("a");
  link.href = endereco;
  link.download = nomeDoArquivo;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(endereco);
}
