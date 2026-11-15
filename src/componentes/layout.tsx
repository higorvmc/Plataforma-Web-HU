import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAutenticacao } from "../contextos/contexto-autenticacao";

export default function Layout() {
  const { usuario, sair } = useAutenticacao();
  const navegar = useNavigate();

  function aoSair() {
    sair();
    navegar("/login");
  }

  return (
    <>
      <header className="topo">
        <strong>HU · Agendamento de Retornos</strong>
        <nav>
          <NavLink to="/pedidos">Pedidos</NavLink>
          <NavLink to="/consultas">Consultas</NavLink>
          <NavLink to="/pacientes">Pacientes</NavLink>
          <NavLink to="/atendimentos">Atendimentos</NavLink>
          {usuario?.perfil === "CHEFE" && (
            <>
              <NavLink to="/usuarios">Usuários</NavLink>
              <NavLink to="/catalogo">Médicos</NavLink>
              <NavLink to="/interacoes">Interações</NavLink>
            </>
          )}
        </nav>
        <div className="usuario">
          <span>
            {usuario?.nome} ({usuario?.perfil === "CHEFE" ? "Chefe" : "Atendente"})
          </span>
          <button className="secundario" onClick={aoSair}>
            Sair
          </button>
        </div>
      </header>
      <main>
        <Outlet />
      </main>
    </>
  );
}
