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
    <div className="estrutura">
      <aside className="menu-lateral">
        <strong className="marca">HU · Agendamento de Retornos</strong>

        <nav>
          <NavLink to="/pedidos">Pedidos</NavLink>
          <NavLink to="/consultas">Consultas</NavLink>
          <NavLink to="/pacientes">Pacientes</NavLink>
          <NavLink to="/atendimentos">Atendimentos</NavLink>

          {usuario?.perfil === "CHEFE" && (
            <>
              <span className="grupo">Chefia</span>
              <NavLink to="/usuarios">Usuários</NavLink>
              <NavLink to="/catalogo">Médicos</NavLink>
              <NavLink to="/interacoes">Interações</NavLink>
              <NavLink to="/relatorios">Relatórios</NavLink>
            </>
          )}
        </nav>

        <div className="usuario">
          <span>
            {usuario?.nome}
            <small>{usuario?.perfil === "CHEFE" ? "Chefe" : "Atendente"}</small>
          </span>
          <button onClick={aoSair}>Sair</button>
        </div>
      </aside>

      <main>
        <Outlet />
      </main>
    </div>
  );
}
