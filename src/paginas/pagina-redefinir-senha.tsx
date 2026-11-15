import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../servicos/api";

export default function PaginaRedefinirSenha() {
  const [parametros] = useSearchParams();
  const token = parametros.get("token") ?? "";

  const [senha, setSenha] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErro("");

    if (senha !== confirmacao) {
      setErro("As senhas não são iguais.");
      return;
    }

    setEnviando(true);
    try {
      const resposta = await api<{ mensagem: string }>("POST", "/autenticacao/redefinir-senha", { token, novaSenha: senha });
      setMensagem(resposta.mensagem);
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="login">
      <form className="cartao" onSubmit={enviar}>
        <h2>Nova senha</h2>

        {!token ? (
          <p className="erro">Link inválido. Peça um novo na tela de login.</p>
        ) : mensagem ? (
          <p className="ok">{mensagem}</p>
        ) : (
          <>
            <label>
              Nova senha (mínimo 8 caracteres)
              <input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} minLength={8} autoFocus required />
            </label>
            <label>
              Confirmar nova senha
              <input type="password" value={confirmacao} onChange={(e) => setConfirmacao(e.target.value)} required />
            </label>
            {erro && <p className="erro">{erro}</p>}
            <button type="submit" disabled={enviando}>
              {enviando ? "Salvando..." : "Mudar senha"}
            </button>
          </>
        )}

        <Link className="link" to="/login">
          Ir para o login
        </Link>
      </form>
    </div>
  );
}
