import type { ReactNode } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { ProvedorAutenticacao, useAutenticacao } from "./contextos/contexto-autenticacao";
import Layout from "./componentes/layout";
import PaginaLogin from "./paginas/pagina-login";
import PaginaEsqueciSenha from "./paginas/pagina-esqueci-senha";
import PaginaRedefinirSenha from "./paginas/pagina-redefinir-senha";
import PaginaPedidos from "./paginas/pagina-pedidos";
import PaginaConsultas from "./paginas/pagina-consultas";
import PaginaPacientes from "./paginas/pagina-pacientes";
import PaginaUsuarios from "./paginas/pagina-usuarios";
import PaginaCatalogo from "./paginas/pagina-catalogo";
import PaginaAtendimentos from "./paginas/pagina-atendimentos";
import PaginaInteracoes from "./paginas/pagina-interacoes";
import PaginaRelatorios from "./paginas/pagina-relatorios";

// RN01: só entra nas telas quem estiver logado
function AreaRestrita() {
  const { usuario, carregando } = useAutenticacao();
  if (carregando) return <p className="carregando">Carregando...</p>;
  return usuario ? <Layout /> : <Navigate to="/login" replace />;
}

// RF13: telas só do chefe
function SomenteChefe({ children }: { children: ReactNode }) {
  const { usuario } = useAutenticacao();
  return usuario?.perfil === "CHEFE" ? <>{children}</> : <Navigate to="/pedidos" replace />;
}

export default function Aplicacao() {
  return (
    <ProvedorAutenticacao>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<PaginaLogin />} />
          <Route path="/esqueci-senha" element={<PaginaEsqueciSenha />} />
          <Route path="/redefinir-senha" element={<PaginaRedefinirSenha />} />
          <Route element={<AreaRestrita />}>
            <Route path="/pedidos" element={<PaginaPedidos />} />
            <Route path="/consultas" element={<PaginaConsultas />} />
            <Route path="/pacientes" element={<PaginaPacientes />} />
            <Route path="/atendimentos" element={<PaginaAtendimentos />} />
            <Route
              path="/usuarios"
              element={
                <SomenteChefe>
                  <PaginaUsuarios />
                </SomenteChefe>
              }
            />
            <Route
              path="/catalogo"
              element={
                <SomenteChefe>
                  <PaginaCatalogo />
                </SomenteChefe>
              }
            />
            <Route
              path="/interacoes"
              element={
                <SomenteChefe>
                  <PaginaInteracoes />
                </SomenteChefe>
              }
            />
            <Route
              path="/relatorios"
              element={
                <SomenteChefe>
                  <PaginaRelatorios />
                </SomenteChefe>
              }
            />
          </Route>
          <Route path="*" element={<Navigate to="/pedidos" replace />} />
        </Routes>
      </BrowserRouter>
    </ProvedorAutenticacao>
  );
}
