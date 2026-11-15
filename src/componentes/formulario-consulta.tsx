import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { api } from "../servicos/api";
import type { Medico, Paciente } from "../tipos";

interface Props {
  cpfInicial?: string;
  pedidoId?: number;
  aoConcluir: () => void;
  aoFechar: () => void;
}

// Usado em "Nova consulta" e ao atender um pedido de agendamento do chatbot
export default function FormularioConsulta({ cpfInicial = "", pedidoId, aoConcluir, aoFechar }: Props) {
  const [cpf, setCpf] = useState(cpfInicial.replace(/\D/g, ""));
  const [paciente, setPaciente] = useState<Paciente | null>(null);
  const [medicos, setMedicos] = useState<Medico[]>([]);
  const [medicoId, setMedicoId] = useState("");
  const [dataHora, setDataHora] = useState("");
  const [erro, setErro] = useState("");

  useEffect(() => {
    api<Medico[]>("GET", "/catalogo/medicos").then(setMedicos).catch((e) => setErro(e.message));
  }, []);

  // Procura o paciente assim que o CPF tiver 11 números
  useEffect(() => {
    if (cpf.length !== 11) {
      setPaciente(null);
      return;
    }
    api<Paciente>("GET", `/pacientes/${cpf}`)
      .then(setPaciente)
      .catch(() => setPaciente(null));
  }, [cpf]);

  async function salvar(e: FormEvent) {
    e.preventDefault();
    setErro("");
    try {
      await api("POST", "/consultas", {
        pacienteCpf: cpf,
        medicoId: Number(medicoId),
        dataHora: dataHora ? new Date(dataHora).toISOString() : "",
        pedidoId,
      });
      aoConcluir();
    } catch (e) {
      setErro((e as Error).message);
    }
  }

  return (
    <div className="fundo">
      <form className="modal" onSubmit={salvar}>
        <h3>{pedidoId ? "Agendar consulta do pedido" : "Nova consulta"}</h3>

        <label>
          CPF do paciente
          <input value={cpf} onChange={(e) => setCpf(e.target.value.replace(/\D/g, "").slice(0, 11))} placeholder="Só números" />
        </label>
        {cpf.length === 11 &&
          (paciente ? (
            <p className="ok">Paciente: {paciente.nome}</p>
          ) : (
            <p className="erro">Paciente não cadastrado. Cadastre-o na tela Pacientes primeiro.</p>
          ))}

        <label>
          Médico
          <select value={medicoId} onChange={(e) => setMedicoId(e.target.value)} required>
            <option value="">Selecione...</option>
            {medicos.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nome} — {m.especialidade.nome}
              </option>
            ))}
          </select>
        </label>

        <label>
          Data e horário
          <input type="datetime-local" value={dataHora} onChange={(e) => setDataHora(e.target.value)} required />
        </label>

        {erro && <p className="erro">{erro}</p>}

        <div className="acoes">
          <button type="button" className="secundario" onClick={aoFechar}>
            Fechar
          </button>
          <button type="submit" disabled={!paciente}>
            Agendar
          </button>
        </div>
      </form>
    </div>
  );
}
