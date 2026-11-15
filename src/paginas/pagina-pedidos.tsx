import { useCallback, useEffect, useState } from "react";
import { api } from "../servicos/api";
import FormularioConsulta from "../componentes/formulario-consulta";
import { formatarCpf, formatarDataHora } from "../utilitarios/formatacao";
import type { Consulta, Pedido } from "../tipos";

const ROTULO_TIPO = {
  REMARCACAO: "Marcar / remarcar",
  CANCELAMENTO: "Cancelar consulta",
  LISTAGEM: "Ver consultas",
} as const;

export default function PaginaPedidos() {
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [status, setStatus] = useState("PENDENTE");
  const [erro, setErro] = useState("");
  const [agendando, setAgendando] = useState<Pedido | null>(null);
  const [cancelando, setCancelando] = useState<Pedido | null>(null);

  const carregar = useCallback(async () => {
    try {
      setPedidos(await api<Pedido[]>("GET", `/pedidos${status ? `?status=${status}` : ""}`));
      setErro("");
    } catch (e) {
      setErro((e as Error).message);
    }
  }, [status]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  async function fechar(p: Pedido, novoStatus: "ATENDIDO" | "REJEITADO") {
    try {
      await api("PATCH", `/pedidos/${p.id}/status`, { status: novoStatus });
      carregar();
    } catch (e) {
      setErro((e as Error).message);
    }
  }

  return (
    <>
      <div className="titulo">
        <h2>Pedidos dos pacientes (WhatsApp)</h2>
        <button className="secundario" onClick={carregar}>
          Atualizar
        </button>
      </div>

      <select className="busca" value={status} onChange={(e) => setStatus(e.target.value)}>
        <option value="PENDENTE">Pendentes</option>
        <option value="ATENDIDO">Atendidos</option>
        <option value="REJEITADO">Rejeitados</option>
        <option value="">Todos</option>
      </select>

      {erro && <p className="erro">{erro}</p>}

      <table>
        <thead>
          <tr>
            <th>Recebido em</th>
            <th>Pedido</th>
            <th>Paciente</th>
            <th>O que o paciente informou</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {pedidos.map((p) => (
            <tr key={p.id}>
              <td>{formatarDataHora(p.criadoEm)}</td>
              <td>{ROTULO_TIPO[p.tipo]}</td>
              <td>
                {p.paciente ? p.paciente.nome : <span className="aviso">Não cadastrado</span>}
                <br />
                <span className="suave">
                  {formatarCpf(p.cpfInformado)} · {p.telefone}
                </span>
                {p.telefoneDivergente && (
                  <div className="aviso">Telefone diferente do cadastro. Confirme a identidade antes de atender.</div>
                )}
              </td>
              <td>
                {p.especialidadeInformada && <div>Especialidade: {p.especialidadeInformada}</div>}
                {p.medicoInformado && <div>Médico: {p.medicoInformado}</div>}
                {p.dataPreferencia && <div>Preferência: {p.dataPreferencia}</div>}
                {p.detalhe && <div>{p.detalhe}</div>}
              </td>
              <td className="acoes">
                {p.status !== "PENDENTE" && <span className={`selo ${p.status.toLowerCase()}`}>{p.status}</span>}
                {p.status === "PENDENTE" && (
                  <>
                    {p.tipo === "REMARCACAO" && <button onClick={() => setAgendando(p)}>Agendar</button>}
                    {p.tipo === "CANCELAMENTO" && (
                      <button className="perigo" onClick={() => setCancelando(p)}>
                        Cancelar consulta
                      </button>
                    )}
                    <button className="secundario" onClick={() => fechar(p, "ATENDIDO")}>
                      Marcar atendido
                    </button>
                    <button className="secundario" onClick={() => fechar(p, "REJEITADO")}>
                      Rejeitar
                    </button>
                  </>
                )}
              </td>
            </tr>
          ))}
          {pedidos.length === 0 && (
            <tr>
              <td colSpan={5} className="vazio">
                Nenhum pedido encontrado.
              </td>
            </tr>
          )}
        </tbody>
      </table>

      {agendando && (
        <FormularioConsulta
          cpfInicial={agendando.cpfInformado}
          pedidoId={agendando.id}
          aoFechar={() => setAgendando(null)}
          aoConcluir={() => {
            setAgendando(null);
            carregar();
          }}
        />
      )}

      {cancelando && (
        <ModalCancelamento
          pedido={cancelando}
          aoFechar={() => setCancelando(null)}
          aoConcluir={() => {
            setCancelando(null);
            carregar();
          }}
        />
      )}
    </>
  );
}

// Lista as consultas ativas do paciente para o atendente escolher qual cancelar
function ModalCancelamento({ pedido, aoConcluir, aoFechar }: { pedido: Pedido; aoConcluir: () => void; aoFechar: () => void }) {
  const cpf = pedido.paciente?.cpf ?? pedido.cpfInformado.replace(/\D/g, "");
  const [consultas, setConsultas] = useState<Consulta[]>([]);
  const [erro, setErro] = useState("");

  useEffect(() => {
    // CPF inválido: não consulta (evita listar consultas de outras pessoas)
    if (cpf.length !== 11) {
      setErro("O CPF informado pelo paciente não é válido. Marque o pedido como rejeitado ou atendido.");
      return;
    }
    api<Consulta[]>("GET", `/consultas?pacienteCpf=${cpf}`)
      .then((lista) => setConsultas(lista.filter((c) => c.status !== "CANCELADA")))
      .catch((e) => setErro(e.message));
  }, [cpf]);

  async function cancelar(id: number) {
    try {
      await api("PATCH", `/consultas/${id}/cancelar`, {
        pedidoId: pedido.id,
        motivo: "Cancelamento solicitado pelo paciente (chatbot)",
      });
      aoConcluir();
    } catch (e) {
      setErro((e as Error).message);
    }
  }

  return (
    <div className="fundo">
      <div className="modal">
        <h3>Cancelar consulta</h3>
        {pedido.detalhe && <p className="suave">O paciente escreveu: {pedido.detalhe}</p>}
        {pedido.telefoneDivergente && (
          <p className="aviso">O telefone do WhatsApp não é o cadastrado para este paciente. Confirme a identidade antes de cancelar.</p>
        )}

        {erro && <p className="erro">{erro}</p>}

        {consultas.map((c) => (
          <div key={c.id} className="linha-consulta">
            <span>
              {formatarDataHora(c.dataHora)} · {c.medico.nome}
            </span>
            <button className="perigo" onClick={() => cancelar(c.id)}>
              Cancelar esta
            </button>
          </div>
        ))}
        {!erro && consultas.length === 0 && <p className="vazio">Nenhuma consulta ativa encontrada para este CPF.</p>}

        <div className="acoes">
          <button className="secundario" onClick={aoFechar}>
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
