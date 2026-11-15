import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from "typeorm";
import { StatusNotificacao, TipoNotificacao } from "./enumeracoes";
import { Consulta } from "./consulta";

// RF14: fila de avisos para os pacientes. A plataforma grava aqui e o chatbot,
// que tem o acesso ao WhatsApp, busca os pendentes e envia.
@Entity()
export class Notificacao {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: "enum", enum: TipoNotificacao })
  tipo!: TipoNotificacao;

  // Número já com DDI, pronto para o WhatsApp
  @Column({ type: "varchar", length: 20 })
  telefone!: string;

  @Column({ type: "text" })
  mensagem!: string;

  @ManyToOne(() => Consulta, { nullable: true })
  @JoinColumn({ name: "consultaId" })
  consulta!: Consulta | null;

  @Column({ type: "enum", enum: StatusNotificacao, default: StatusNotificacao.PENDENTE })
  status!: StatusNotificacao;

  @Column({ type: "int", default: 0 })
  tentativas!: number;

  @Column({ type: "varchar", length: 500, nullable: true })
  erro!: string | null;

  @CreateDateColumn()
  criadaEm!: Date;

  @Column({ type: "datetime", nullable: true })
  enviadaEm!: Date | null;
}
