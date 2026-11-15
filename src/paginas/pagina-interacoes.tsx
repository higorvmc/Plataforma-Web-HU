import { useCallback, useEffect, useState } from "react";
import { api } from "../servicos/api";
import { formatarDataHora } from "../utilitarios/formatacao";
import type { Interacao } from "../tipos";

export default function PaginaInteracoes() {
  const [interacoes, setInteracoes] = useState<Interacao[]>([]);
  const [telefone, setTelefone] = useState("");
  const [erro, setErro] = useState("");

  const carregar = useCallback(async () => {
    try {
      setInteracoes(await api<Interacao[]>("GET", `/interacoes?telefone=${encodeURIComponent(telefone)}`));
      setErro("");
    } catch (e) {
      setErro((e as Error).message);
    }
  }, [telefone]);

  useEffect(() => {
    const espera = setTimeout(carregar, 300);
    return () => clearTimeout(espera);
  }, [carregar]);

  return (
    <>
      <div className="titulo">
        <h2>Interações do chatbot</h2>
        <button className="secundario" onClick={carregar}>
          Atualizar
        </button>
      </div>

      <input
        className="busca"
        placeholder="Filtrar pelo telefone (só números)"
        value={telefone}
        onChange={(e) => setTelefone(e.target.value)}
      />

      {erro && <p className="erro">{erro}</p>}

      <table>
        <thead>
          <tr>
            <th>Data</th>
            <th>Telefone</th>
            <th>O paciente enviou</th>
            <th>O chatbot respondeu</th>
          </tr>
        </thead>
        <tbody>
          {interacoes.map((i) => (
            <tr key={i.id}>
              <td>{formatarDataHora(i.criadoEm)}</td>
              <td>
                {i.telefone}
                {i.paciente && (
                  <>
                    <br />
                    <span className="suave">{i.paciente.nome}</span>
                  </>
                )}
              </td>
              <td className="texto-longo">{i.mensagem}</td>
              <td className="texto-longo">{i.resposta ?? "—"}</td>
            </tr>
          ))}
          {interacoes.length === 0 && (
            <tr>
              <td colSpan={4} className="vazio">
                Nenhuma interação registrada.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </>
  );
}
