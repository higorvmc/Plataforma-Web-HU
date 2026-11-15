import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { api } from "../servicos/api";
import type { Especialidade, Medico } from "../tipos";

export default function PaginaCatalogo() {
  const [especialidades, setEspecialidades] = useState<Especialidade[]>([]);
  const [medicos, setMedicos] = useState<Medico[]>([]);
  const [novaEspecialidade, setNovaEspecialidade] = useState("");
  const [novoMedico, setNovoMedico] = useState({ nome: "", especialidadeId: "" });
  const [erro, setErro] = useState("");

  const carregar = useCallback(async () => {
    try {
      const [listaEspecialidades, listaMedicos] = await Promise.all([
        api<Especialidade[]>("GET", "/catalogo/especialidades"),
        api<Medico[]>("GET", "/catalogo/medicos"),
      ]);
      setEspecialidades(listaEspecialidades);
      setMedicos(listaMedicos);
    } catch (e) {
      setErro((e as Error).message);
    }
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  async function adicionarEspecialidade(e: FormEvent) {
    e.preventDefault();
    setErro("");
    try {
      await api("POST", "/catalogo/especialidades", { nome: novaEspecialidade });
      setNovaEspecialidade("");
      carregar();
    } catch (e) {
      setErro((e as Error).message);
    }
  }

  async function adicionarMedico(e: FormEvent) {
    e.preventDefault();
    setErro("");
    try {
      await api("POST", "/catalogo/medicos", {
        nome: novoMedico.nome,
        especialidadeId: Number(novoMedico.especialidadeId),
      });
      setNovoMedico({ nome: "", especialidadeId: "" });
      carregar();
    } catch (e) {
      setErro((e as Error).message);
    }
  }

  return (
    <>
      <div className="titulo">
        <h2>Médicos e especialidades</h2>
      </div>

      {erro && <p className="erro">{erro}</p>}

      <div className="duas-colunas">
        <section>
          <h3>Especialidades</h3>
          <form className="linha-form" onSubmit={adicionarEspecialidade}>
            <input
              value={novaEspecialidade}
              onChange={(e) => setNovaEspecialidade(e.target.value)}
              placeholder="Nova especialidade"
              required
            />
            <button type="submit">Adicionar</button>
          </form>
          <table>
            <thead>
              <tr>
                <th>Nome</th>
              </tr>
            </thead>
            <tbody>
              {especialidades.map((e) => (
                <tr key={e.id}>
                  <td>{e.nome}</td>
                </tr>
              ))}
              {especialidades.length === 0 && (
                <tr>
                  <td className="vazio">Nenhuma especialidade.</td>
                </tr>
              )}
            </tbody>
          </table>
        </section>

        <section>
          <h3>Médicos</h3>
          <form className="linha-form" onSubmit={adicionarMedico}>
            <input
              value={novoMedico.nome}
              onChange={(e) => setNovoMedico({ ...novoMedico, nome: e.target.value })}
              placeholder="Nome do médico"
              required
            />
            <select
              value={novoMedico.especialidadeId}
              onChange={(e) => setNovoMedico({ ...novoMedico, especialidadeId: e.target.value })}
              required
            >
              <option value="">Especialidade...</option>
              {especialidades.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.nome}
                </option>
              ))}
            </select>
            <button type="submit">Adicionar</button>
          </form>
          <table>
            <thead>
              <tr>
                <th>Nome</th>
                <th>Especialidade</th>
              </tr>
            </thead>
            <tbody>
              {medicos.map((m) => (
                <tr key={m.id}>
                  <td>{m.nome}</td>
                  <td>{m.especialidade.nome}</td>
                </tr>
              ))}
              {medicos.length === 0 && (
                <tr>
                  <td colSpan={2} className="vazio">
                    Nenhum médico.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </section>
      </div>
    </>
  );
}
