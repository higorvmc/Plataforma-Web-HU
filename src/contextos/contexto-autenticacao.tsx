import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { api, guardarToken, lerToken, limparToken } from "../servicos/api";
import type { Perfil } from "../tipos";

interface Usuario {
  id: number;
  nome: string;
  perfil: Perfil;
}

interface Contexto {
  usuario: Usuario | null;
  carregando: boolean;
  entrar: (cpf: string, senha: string) => Promise<void>;
  sair: () => void;
}

const ContextoAutenticacao = createContext<Contexto>(null as unknown as Contexto);

export const useAutenticacao = () => useContext(ContextoAutenticacao);

export function ProvedorAutenticacao({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [carregando, setCarregando] = useState(true);

  // Ao abrir o site, se já houver token guardado, descobre quem é o usuário
  useEffect(() => {
    if (!lerToken()) {
      setCarregando(false);
      return;
    }
    api<Usuario>("GET", "/autenticacao/eu")
      .then(setUsuario)
      .catch(() => limparToken())
      .finally(() => setCarregando(false));
  }, []);

  async function entrar(cpf: string, senha: string) {
    const resposta = await api<{ token: string; usuario: Usuario }>("POST", "/autenticacao/entrar", { cpf, senha });
    guardarToken(resposta.token);
    setUsuario(resposta.usuario);
  }

  function sair() {
    limparToken();
    setUsuario(null);
  }

  return (
    <ContextoAutenticacao.Provider value={{ usuario, carregando, entrar, sair }}>
      {children}
    </ContextoAutenticacao.Provider>
  );
}
