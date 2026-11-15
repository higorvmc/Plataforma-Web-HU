import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { api } from "../servicos/api";
import { formatarCpf } from "../utilitarios/formatacao";
import type { Paciente } from "../tipos";

interface Formulario {
  editando: boolean;
  cpf: string;
  nome: string;
  telefone: string;
}

export default function PaginaPacientes() {
  const [pacientes, setPacientes] = useState<Paciente[]>([]);
  const [busca, setBusca] = useState("");
  const [formulario, setFormulario] = useState<Formulario | null>(null);
  const [erro, setErro] = useState("");

  const carregar = useCallback(async () => {
    try {
      setPacientes(await api<Paciente[]>("GET", `/pacientes?busca=${encodeURIComponent(busca)}`));
    } catch (e) {
      setErro((e as Error).message);
    }
  }, [busca]);

  // Espera 300 ms depois de parar de digitar antes de buscar (RF12)
  useEffect(() => {
    const espera = setTimeout(carregar, 300);
    return () => clearTimeout(espera);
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
      const { cpf, nome, telefone, editando } = formulario;
      if (editando) await api("PUT", `/pacientes/${cpf}`, { nome, telefone });
      else await api("POST", "/pacientes", { cpf, nome, telefone });
      setFormulario(null);
      carregar();
    } catch (e) {
      setErro((e as Error).message);
    }
  }

  async function excluir(p: Paciente) {
    if (!window.confirm(`Excluir o paciente ${p.nome}?`)) return;
    setErro("");
    try {
      await api("DELETE", `/pacientes/${p.cpf}`);
      carregar();
    } catch (e) {
      setErro((e as Error).message);
    }
  }

  return (
    <>
      <div className="titulo">
        <h2>Pacientes</h2>
        <button onClick={() => abrir({ editando: false, cpf: "", nome: "", telefone: "" })}>Novo paciente</button>
      </div>

      <input className="busca" placeholder="Buscar por nome ou CPF" value={busca} onChange={(e) => setBusca(e.target.value)} />

      {!formulario && erro && <p className="erro">{erro}</p>}

      <table>
        <thead>
          <tr>
            <th>CPF</th>
            <th>Nome</th>
            <th>Telefone</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {pacientes.map((p) => (
            <tr key={p.cpf}>
              <td>{formatarCpf(p.cpf)}</td>
              <td>{p.nome}</td>
              <td>{p.telefone}</td>
              <td className="acoes">
                <button className="secundario" onClick={() => abrir({ editando: true, ...p })}>
                  Editar
                </button>
                <button className="perigo" onClick={() => excluir(p)}>
                  Excluir
                </button>
              </td>
            </tr>
          ))}
          {pacientes.length === 0 && (
            <tr>
              <td colSpan={4} className="vazio">
                Nenhum paciente encontrado.
              </td>
            </tr>
          )}
        </tbody>
      </table>

      {formulario && (
        <div className="fundo">
          <form className="modal" onSubmit={salvar}>
            <h3>{formulario.editando ? "Editar paciente" : "Novo paciente"}</h3>
            <label>
              CPF
              <input
                value={formulario.cpf}
                disabled={formulario.editando}
                onChange={(e) => setFormulario({ ...formulario, cpf: e.target.value.replace(/\D/g, "").slice(0, 11) })}
                placeholder="Só números"
                required
              />
            </label>
            <label>
              Nome
              <input value={formulario.nome} onChange={(e) => setFormulario({ ...formulario, nome: e.target.value })} required />
            </label>
            <label>
              Telefone (WhatsApp)
              <input
                value={formulario.telefone}
                onChange={(e) => setFormulario({ ...formulario, telefone: e.target.value })}
                placeholder="67999990000"
                required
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
