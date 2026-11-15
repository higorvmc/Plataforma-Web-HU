import { useState } from "react";
import type { FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAutenticacao } from "../contextos/contexto-autenticacao";

export default function PaginaLogin() {
  const { usuario, carregando, entrar } = useAutenticacao();
  const navegar = useNavigate();
  const [cpf, setCpf] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  if (!carregando && usuario) return <Navigate to="/pedidos" replace />;

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErro("");
    setEnviando(true);
    try {
      await entrar(cpf, senha);
      navegar("/pedidos");
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="login">
      <form className="cartao" onSubmit={enviar}>
        <h2>Agendamento de Retornos</h2>
        <p className="suave">Acesso para atendentes e chefia do ambulatório</p>

        <label>
          CPF
          <input value={cpf} onChange={(e) => setCpf(e.target.value)} placeholder="000.000.000-00" autoFocus required />
        </label>
        <label>
          Senha
          <input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} required />
        </label>

        {erro && <p className="erro">{erro}</p>}

        <button type="submit" disabled={enviando}>
          {enviando ? "Entrando..." : "Entrar"}
        </button>

        <Link className="link" to="/esqueci-senha">
          Esqueci minha senha
        </Link>
      </form>
    </div>
  );
}
