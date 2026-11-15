import { useCallback, useEffect, useState } from "react";
import { api } from "../servicos/api";
import FormularioConsulta from "../componentes/formulario-consulta";
import { formatarCpf, formatarDataHora } from "../utilitarios/formatacao";
import type { Consulta, LinhaHistorico } from "../tipos";

const ROTULO_AVISO = {
  PENDENTE: "Aviso na fila",
  ENVIADA: "Paciente avisado",
  FALHOU: "Aviso não enviado: avise por telefone",
} as const;

export default function PaginaConsultas() {
  const [consultas, setConsultas] = useState<Consulta[]>([]);
  const [status, setStatus] = useState("");
  const [erro, setErro] = useState("");
  const [novaAberta, setNovaAberta] = useState(false);
  const [historico, setHistorico] = useState<{ id: number; linhas: LinhaHistorico[] } | null>(null);

  const carregar = useCallback(async () => {
    try {
      setConsultas(await api<Consulta[]>("GET", `/consultas${status ? `?status=${status}` : ""}`));
      setErro("");
    } catch (e) {
      setErro((e as Error).message);
    }
  }, [status]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  async function mudar(id: number, acao: "confirmar" | "cancelar", corpo?: unknown) {
    try {
      await api("PATCH", `/consultas/${id}/${acao}`, corpo);
      carregar();
    } catch (e) {
      setErro((e as Error).message);
    }
  }

  function cancelar(c: Consulta) {
    const motivo = window.prompt(`Cancelar a consulta de ${c.paciente.nome}?\nMotivo (opcional):`);
    if (motivo === null) return; // clicou em "Cancelar" na caixinha
    mudar(c.id, "cancelar", { motivo });
  }

  async function verHistorico(id: number) {
    try {
      setHistorico({ id, linhas: await api<LinhaHistorico[]>("GET", `/consultas/${id}/historico`) });
    } catch (e) {
      setErro((e as Error).message);
    }
  }

  return (
    <>
      <div className="titulo">
        <h2>Consultas</h2>
        <button onClick={() => setNovaAberta(true)}>Nova consulta</button>
      </div>

      <select className="busca" value={status} onChange={(e) => setStatus(e.target.value)}>
        <option value="">Todas</option>
        <option value="AGENDADA">Agendadas</option>
        <option value="CONFIRMADA">Confirmadas</option>
        <option value="CANCELADA">Canceladas</option>
      </select>

      {erro && <p className="erro">{erro}</p>}

      <table>
        <thead>
          <tr>
            <th>Data e horário</th>
            <th>Paciente</th>
            <th>Médico</th>
            <th>Status</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {consultas.map((c) => (
            <tr key={c.id}>
              <td>{formatarDataHora(c.dataHora)}</td>
              <td>
                {c.paciente.nome}
                <br />
                <span className="suave">{formatarCpf(c.paciente.cpf)}</span>
              </td>
              <td>
                {c.medico.nome}
                <br />
                <span className="suave">{c.medico.especialidade.nome}</span>
              </td>
              <td>
                <span className={`selo ${c.status.toLowerCase()}`}>{c.status}</span>
                {c.notificacao && (
                  <div className={c.notificacao === "FALHOU" ? "aviso" : "suave"}>{ROTULO_AVISO[c.notificacao]}</div>
                )}
              </td>
              <td className="acoes">
                {c.status === "AGENDADA" && <button onClick={() => mudar(c.id, "confirmar")}>Confirmar</button>}
                {c.status !== "CANCELADA" && (
                  <button className="perigo" onClick={() => cancelar(c)}>
                    Cancelar
                  </button>
                )}
                <button className="secundario" onClick={() => verHistorico(c.id)}>
                  Histórico
                </button>
              </td>
            </tr>
          ))}
          {consultas.length === 0 && (
            <tr>
              <td colSpan={5} className="vazio">
                Nenhuma consulta encontrada.
              </td>
            </tr>
          )}
        </tbody>
      </table>

      {novaAberta && (
        <FormularioConsulta
          aoFechar={() => setNovaAberta(false)}
          aoConcluir={() => {
            setNovaAberta(false);
            carregar();
          }}
        />
      )}

      {historico && (
        <div className="fundo">
          <div className="modal">
            <h3>Histórico da consulta #{historico.id}</h3>
            <ul className="historico">
              {historico.linhas.map((l) => (
                <li key={l.id}>
                  <strong>{l.acao}</strong> · {formatarDataHora(l.criadoEm)} · {l.usuario?.nome ?? "Chatbot"}
                  {l.detalhes && <div className="suave">{l.detalhes}</div>}
                </li>
              ))}
            </ul>
            <div className="acoes">
              <button className="secundario" onClick={() => setHistorico(null)}>
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
