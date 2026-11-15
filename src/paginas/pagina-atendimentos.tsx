import { useCallback, useEffect, useState } from "react";
import { api } from "../servicos/api";
import { formatarCpf, formatarDataHora } from "../utilitarios/formatacao";
import type { Atendimento } from "../tipos";

const ROTULO_STATUS = {
  ABERTO: "Aberto",
  EM_ANDAMENTO: "Em andamento",
  ENCERRADO: "Encerrado",
} as const;

export default function PaginaAtendimentos() {
  const [atendimentos, setAtendimentos] = useState<Atendimento[]>([]);
  const [status, setStatus] = useState("ATIVOS");
  const [erro, setErro] = useState("");

  const carregar = useCallback(async () => {
    try {
      setAtendimentos(await api<Atendimento[]>("GET", `/atendimentos${status ? `?status=${status}` : ""}`));
      setErro("");
    } catch (e) {
      setErro((e as Error).message);
    }
  }, [status]);

  // Busca ao abrir e depois a cada 30 segundos, para novos pedidos de atendimento aparecerem
  useEffect(() => {
    carregar();
    const intervalo = setInterval(carregar, 30000);
    return () => clearInterval(intervalo);
  }, [carregar]);

  async function mudar(id: number, acao: "assumir" | "encerrar", corpo?: unknown) {
    try {
      await api("PATCH", `/atendimentos/${id}/${acao}`, corpo);
    } catch (e) {
      setErro((e as Error).message);
    }
    carregar();
  }

  function encerrar(a: Atendimento) {
    const observacao = window.prompt("Observação sobre o atendimento (opcional):");
    if (observacao === null) return; // clicou em "Cancelar" na caixinha
    mudar(a.id, "encerrar", { observacao });
  }

  return (
    <>
      <div className="titulo">
        <h2>Atendimentos pedidos pelo chatbot</h2>
        <button className="secundario" onClick={carregar}>
          Atualizar
        </button>
      </div>

      <select className="busca" value={status} onChange={(e) => setStatus(e.target.value)}>
        <option value="ATIVOS">Abertos e em andamento</option>
        <option value="ABERTO">Só abertos</option>
        <option value="EM_ANDAMENTO">Só em andamento</option>
        <option value="ENCERRADO">Encerrados</option>
        <option value="">Todos</option>
      </select>

      {erro && <p className="erro">{erro}</p>}

      <table>
        <thead>
          <tr>
            <th>Recebido em</th>
            <th>Paciente</th>
            <th>Motivo</th>
            <th>Responsável</th>
            <th>Situação</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {atendimentos.map((a) => (
            <tr key={a.id}>
              <td>{formatarDataHora(a.criadoEm)}</td>
              <td>
                {a.paciente ? a.paciente.nome : <span className="aviso">Não identificado</span>}
                <br />
                <span className="suave">
                  {a.paciente ? `${formatarCpf(a.paciente.cpf)} · ` : ""}
                  {a.telefone}
                </span>
              </td>
              <td className="texto-longo">{a.motivo}</td>
              <td>{a.atendente?.nome ?? "—"}</td>
              <td>
                <span className={`selo ${a.status.toLowerCase()}`}>{ROTULO_STATUS[a.status]}</span>
              </td>
              <td className="acoes">
                <a className="botao-link" href={`https://wa.me/${a.telefone}`} target="_blank" rel="noreferrer">
                  WhatsApp
                </a>
                {a.status === "ABERTO" && <button onClick={() => mudar(a.id, "assumir")}>Assumir</button>}
                {a.status !== "ENCERRADO" && (
                  <button className="secundario" onClick={() => encerrar(a)}>
                    Encerrar
                  </button>
                )}
              </td>
            </tr>
          ))}
          {atendimentos.length === 0 && (
            <tr>
              <td colSpan={6} className="vazio">
                Nenhum atendimento encontrado.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </>
  );
}
