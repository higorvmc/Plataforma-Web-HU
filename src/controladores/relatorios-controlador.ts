import { Request, Response } from "express";
import { consultasParaLinhas, lerPeriodo, montarResumo, resumoParaLinhas } from "../servicos/relatorio-servico";
import { paraCsv } from "../utilitarios/csv";

function enviarCsv(res: Response, nomeDoArquivo: string, linhas: (string | number | null)[][]) {
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="${nomeDoArquivo}"`);
  res.send(paraCsv(linhas));
}

// GET /api/relatorios/resumo?de=2026-11-01&ate=2026-11-30
export async function resumoDoPeriodo(req: Request, res: Response) {
  res.json(await montarResumo(lerPeriodo(req.query)));
}

// GET /api/relatorios/resumo.csv?de=...&ate=...
export async function resumoEmCsv(req: Request, res: Response) {
  const periodo = lerPeriodo(req.query);
  const resumo = await montarResumo(periodo);
  enviarCsv(res, `relatorio-resumo-${periodo.deTexto}-a-${periodo.ateTexto}.csv`, resumoParaLinhas(resumo));
}

// GET /api/relatorios/consultas.csv?de=...&ate=...
export async function consultasEmCsv(req: Request, res: Response) {
  const periodo = lerPeriodo(req.query);
  enviarCsv(res, `relatorio-consultas-${periodo.deTexto}-a-${periodo.ateTexto}.csv`, await consultasParaLinhas(periodo));
}
