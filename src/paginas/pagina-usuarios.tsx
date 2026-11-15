import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { api } from "../servicos/api";
import { useAutenticacao } from "../contextos/contexto-autenticacao";
import { formatarCpf } from "../utilitarios/formatacao";
import type { Perfil } from "../tipos";

interface UsuarioLista {
  id: number;
  nome: string;
  email: string;
  cpf: string;
  perfil: Perfil;
  ativo: boolean;
}

interface Formulario {
  id: number | null; // null = novo usuário
  nome: string;
  email: string;
  cpf: string;
  perfil: Perfil;
  senha: string;
}

const VAZIO: Formulario = { id: null, nome: "", email: "", cpf: "", perfil: "ATENDENTE", senha: "" };

export default function PaginaUsuarios() {
  const { usuario: eu } = useAutenticacao();
  const [usuarios, setUsuarios] = useState<UsuarioLista[]>([]);
  const [formulario, setFormulario] = useState<Formulario | null>(null);
  const [erro, setErro] = useState("");

  const carregar = useCallback(async () => {
    try {
      setUsuarios(await api<UsuarioLista[]>("GET", "/usuarios"));
    } catch (e) {
      setErro((e as Error).message);
    }
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  function abrir(dados: Formulario) {
    setErro("");
    setFormulario(dados);
  }

  async function salvar(e: FormEvent) {
    e.preventDefault();
    if (!formulario) return;
    setErro("");
    try {
      const { id, nome, email, cpf, perfil, senha } = formulario;
      if (id === null) await api("POST", "/usuarios", { nome, email, cpf, perfil, senha });
      else await api("PUT", `/usuarios/${id}`, { nome, email, perfil, senha }); // senha vazia = mantém a atual
      setFormulario(null);
      carregar();
    } catch (e) {
      setErro((e as Error).message);
    }
  }

  async function desativar(u: UsuarioLista) {
    if (!window.confirm(`Desativar o acesso de ${u.nome}?`)) return;
    setErro("");
    try {
      await api("DELETE", `/usuarios/${u.id}`);
      carregar();
    } catch (e) {
      setErro((e as Error).message);
    }
  }

  const novo = formulario?.id === null;

  return (
    <>
      <div className="titulo">
        <h2>Usuários</h2>
        <button onClick={() => abrir(VAZIO)}>Novo usuário</button>
      </div>

      {!formulario && erro && <p className="erro">{erro}</p>}

      <table>
        <thead>
          <tr>
            <th>Nome</th>
            <th>E-mail</th>
            <th>CPF</th>
            <th>Perfil</th>
            <th>Situação</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {usuarios.map((u) => (
            <tr key={u.id}>
              <td>{u.nome}</td>
              <td>{u.email}</td>
              <td>{formatarCpf(u.cpf)}</td>
              <td>{u.perfil === "CHEFE" ? "Chefe" : "Atendente"}</td>
              <td>
                <span className={`selo ${u.ativo ? "confirmada" : "cancelada"}`}>{u.ativo ? "Ativo" : "Desativado"}</span>
              </td>
              <td className="acoes">
                <button className="secundario" onClick={() => abrir({ ...u, senha: "" })}>
                  Editar
                </button>
                {u.ativo && u.id !== eu?.id && (
                  <button className="perigo" onClick={() => desativar(u)}>
                    Desativar
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {formulario && (
        <div className="fundo">
          <form className="modal" onSubmit={salvar}>
            <h3>{novo ? "Novo usuário" : "Editar usuário"}</h3>
            <label>
              Nome
              <input value={formulario.nome} onChange={(e) => setFormulario({ ...formulario, nome: e.target.value })} required />
            </label>
            <label>
              E-mail
              <input type="email" value={formulario.email} onChange={(e) => setFormulario({ ...formulario, email: e.target.value })} required />
            </label>
            <label>
              CPF
              <input
                value={formulario.cpf}
                disabled={!novo}
                onChange={(e) => setFormulario({ ...formulario, cpf: e.target.value.replace(/\D/g, "").slice(0, 11) })}
                placeholder="Só números"
                required
              />
            </label>
            <label>
              Perfil
              <select value={formulario.perfil} onChange={(e) => setFormulario({ ...formulario, perfil: e.target.value as Perfil })}>
                <option value="ATENDENTE">Atendente</option>
                <option value="CHEFE">Chefe</option>
              </select>
            </label>
            <label>
              {novo ? "Senha (mínimo 8 caracteres)" : "Nova senha (deixe em branco para manter a atual)"}
              <input
                type="password"
                value={formulario.senha}
                onChange={(e) => setFormulario({ ...formulario, senha: e.target.value })}
                required={novo}
                minLength={novo ? 8 : undefined}
              />
            </label>
            {erro && <p className="erro">{erro}</p>}
            <div className="acoes">
              <button type="button" className="secundario" onClick={() => setFormulario(null)}>
                Cancelar
              </button>
              <button type="submit">Salvar</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
