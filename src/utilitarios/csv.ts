type Celula = string | number | null | undefined;

// Gera um CSV que o Excel brasileiro abre direto: separador ";", acentos corretos (BOM)
// e números com vírgula decimal.
export function paraCsv(linhas: Celula[][]): string {
  const celula = (valor: Celula): string => {
    let texto: string;

    if (valor === null || valor === undefined) {
      texto = "";
    } else if (typeof valor === "number") {
      texto = Number.isInteger(valor) ? String(valor) : String(valor).replace(".", ",");
    } else {
      texto = valor;
      // Evita que o Excel trate um texto como fórmula (ex.: nome começando com "=")
      if (/^[=+\-@\t\r]/.test(texto)) texto = `'${texto}`;
    }

    return /[";\r\n]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
  };

  return "\uFEFF" + linhas.map((linha) => linha.map(celula).join(";")).join("\r\n") + "\r\n";
}
