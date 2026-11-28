import { useCallback, useEffect, useState } from "react";
import { api, baixarArquivo } from "../servicos/api";
import type { Resumo } from "../tipos";

// Data de hoje (e de 29 dias atrás) no formato AAAA-MM-DD, no horário do computador
function dataTexto(diasAtras: number): string {
  const d = new Date();
  d.setDate(d.getDate() - diasAtras);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const brData = (aaaaMmDd: string) => aaaaMmDd.split("-").reverse().join("/");
const porcento = (n: number | null) => (n === null ? "—" : `${n.toLocaleString("pt-BR")}%`);
const horas = (n: number | null) => (n === null ? "—" : `${n.toLocaleString("pt-BR")} h`);

function Indicador({ valor, rotulo, detalhe }: { valor: string | number; rotulo: string; detalhe?: string }) {
  return (
    <div className="indicador">
      <strong>{valor}</strong>
      <span>{rotulo}</span>
      {detalhe && <small>{detalhe}</small>}
    </div>
  );
}

export default function PaginaRelatorios() {
  const [de, setDe] = useState(dataTexto(29));
  const [ate, setAte] = useState(dataTexto(0));
  const [resumo, setResumo] = useState<Resumo | null>(null);
  const [erro, setErro] = useState("");
  const [baixando, setBaixando] = useState(false);

  const carregar = useCallback(async () => {
    if (!de || !ate) return;
    try {
      setResumo(await api<Resumo>("GET", `/relatorios/resumo?de=${de}&ate=${ate}`));
      setErro("");
    } catch (e) {
      setResumo(null);
      setErro((e as Error).message);
    }
  }, [de, ate]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  async function baixar(arquivo: "consultas" | "resumo") {
    setBaixando(true);
    setErro("");
    try {
      await baixarArquivo(`/relatorios/${arquivo}.csv?de=${de}&ate=${ate}`, `relatorio-${arquivo}-${de}-a-${ate}.csv`);
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setBaixando(false);
    }
  }

  return (
    <>
      <div className="titulo">
        <h2>Relatório de desempenho</h2>
      </div>

      <div className="filtros nao-imprimir">
        <label>
          De
          <input type="date" value={de} max={ate} onChange={(e) => setDe(e.target.value)} />
        </label>
        <label>
          Até
          <input type="date" value={ate} min={de} onChange={(e) => setAte(e.target.value)} />
        </label>
        <button disabled={baixando || !resumo} onClick={() => baixar("consultas")}>
          Baixar consultas (CSV)
        </button>
        <button className="secundario" disabled={baixando || !resumo} onClick={() => baixar("resumo")}>
          Baixar resumo (CSV)
        </button>
        <button className="secundario" disabled={!resumo} onClick={() => window.print()}>
          Imprimir / salvar em PDF
        </button>
      </div>

      {erro && <p className="erro">{erro}</p>}

      {resumo && (
        <>
          <p className="suave">
            Período: {brData(resumo.periodo.de)} a {brData(resumo.periodo.ate)}. As consultas são contadas pela
            <strong> data da consulta</strong>; pedidos, atendimentos e avisos, pela <strong>data em que foram recebidos</strong>.
          </p>

          <h3>Consultas</h3>
          <div className="cartoes">
            <Indicador valor={resumo.consultas.total} rotulo="Consultas no período" />
            <Indicador
              valor={resumo.consultas.confirmadas}
              rotulo="Confirmadas"
              detalhe={porcento(resumo.consultas.percentualConfirmadas)}
            />
            <Indicador
              valor={resumo.consultas.canceladas}
              rotulo="Canceladas"
              detalhe={porcento(resumo.consultas.percentualCanceladas)}
            />
            <Indicador valor={resumo.consultas.agendadas} rotulo="Ainda só agendadas" />
          </div>

          <div className="duas-colunas">
            <section>
              <h3>Por especialidade</h3>
              <table>
                <thead>
                  <tr>
                    <th>Especialidade</th>
                    <th>Total</th>
                    <th>Confirm.</th>
                    <th>Cancel.</th>
                  </tr>
                </thead>
                <tbody>
                  {resumo.porEspecialidade.map((e) => (
                    <tr key={e.especialidade}>
                      <td>{e.especialidade}</td>
                      <td>{e.total}</td>
                      <td>{e.confirmadas}</td>
                      <td>{e.canceladas}</td>
                    </tr>
                  ))}
                  {resumo.porEspecialidade.length === 0 && (
                    <tr>
                      <td colSpan={4} className="vazio">
                        Nenhuma consulta no período.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </section>

            <section>
              <h3>Por médico</h3>
              <table>
                <thead>
                  <tr>
                    <th>Médico</th>
                    <th>Total</th>
                    <th>Confirm.</th>
                    <th>Cancel.</th>
                  </tr>
                </thead>
                <tbody>
                  {resumo.porMedico.map((m) => (
                    <tr key={`${m.medico}-${m.especialidade}`}>
                      <td>
                        {m.medico}
                        <br />
                        <span className="suave">{m.especialidade}</span>
                      </td>
                      <td>{m.total}</td>
                      <td>{m.confirmadas}</td>
                      <td>{m.canceladas}</td>
                    </tr>
                  ))}
                  {resumo.porMedico.length === 0 && (
                    <tr>
                      <td colSpan={4} className="vazio">
                        Nenhuma consulta no período.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </section>
          </div>

          <h3>Pedidos do chatbot</h3>
          <div className="cartoes">
            <Indicador valor={resumo.pedidos.total} rotulo="Pedidos recebidos" />
            <Indicador valor={resumo.pedidos.atendidos} rotulo="Atendidos" detalhe={`${resumo.pedidos.rejeitados} rejeitados`} />
            <Indicador valor={resumo.pedidos.pendentes} rotulo="Pendentes" />
            <Indicador valor={horas(resumo.pedidos.tempoMedioRespostaHoras)} rotulo="Tempo médio de resposta" />
          </div>
          <p className="suave">
            Por tipo: {resumo.pedidos.remarcacao} de marcar/remarcar, {resumo.pedidos.cancelamento} de cancelamento e{" "}
            {resumo.pedidos.listagem} de ver consultas.
          </p>

          <h3>Atendimentos e avisos</h3>
          <div className="cartoes">
            <Indicador valor={resumo.atendimentos.total} rotulo="Atendimentos pedidos" detalhe={`${resumo.atendimentos.encerrados} encerrados`} />
            <Indicador valor={horas(resumo.atendimentos.tempoMedioEncerramentoHoras)} rotulo="Tempo médio até encerrar" />
            <Indicador valor={resumo.notificacoes.enviadas} rotulo="Avisos enviados" detalhe={`${resumo.notificacoes.falharam} não enviados`} />
          </div>

          <h3>Desempenho por atendente</h3>
          <table>
            <thead>
              <tr>
                <th>Atendente</th>
                <th>Consultas agendadas</th>
                <th>Pedidos tratados</th>
                <th>Atendimentos encerrados</th>
              </tr>
            </thead>
            <tbody>
              {resumo.atendentes.map((a) => (
                <tr key={a.nome}>
                  <td>{a.nome}</td>
                  <td>{a.consultasAgendadas}</td>
                  <td>{a.pedidosTratados}</td>
                  <td>{a.atendimentosEncerrados}</td>
                </tr>
              ))}
              {resumo.atendentes.length === 0 && (
                <tr>
                  <td colSpan={4} className="vazio">
                    Nenhuma atividade no período.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </>
      )}
    </>
  );
}
