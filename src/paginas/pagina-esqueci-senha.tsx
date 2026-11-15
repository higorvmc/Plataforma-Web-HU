import { useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { api } from "../servicos/api";

export default function PaginaEsqueciSenha() {
  const [cpf, setCpf] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErro("");
    setEnviando(true);
    try {
      const resposta = await api<{ mensagem: string }>("POST", "/autenticacao/esqueci-senha", { cpf });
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
        <h2>Recuperar senha</h2>
        <p className="suave">Informe o seu CPF. Enviaremos um link para o e-mail cadastrado.</p>

        {mensagem ? (
          <p className="ok">{mensagem}</p>
        ) : (
          <>
            <label>
              CPF
              <input value={cpf} onChange={(e) => setCpf(e.target.value)} placeholder="000.000.000-00" autoFocus required />
            </label>
            {erro && <p className="erro">{erro}</p>}
            <button type="submit" disabled={enviando}>
              {enviando ? "Enviando..." : "Enviar link"}
            </button>
          </>
        )}

        <Link className="link" to="/login">
          Voltar para o login
        </Link>
      </form>
    </div>
  );
}
