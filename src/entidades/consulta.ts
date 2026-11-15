import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from "typeorm";
import { Origem, StatusConsulta } from "./enumeracoes";
import { Paciente } from "./paciente";
import { Medico } from "./medico";
import { Pedido } from "./pedido";

// Consulta de retorno de fato marcada (data, horário e médico definidos)
@Entity()
export class Consulta {
  @PrimaryGeneratedColumn()
  id!: number;

  @ManyToOne(() => Paciente, { nullable: false })
  @JoinColumn({ name: "pacienteCpf" })
  paciente!: Paciente;

  @ManyToOne(() => Medico, { nullable: false })
  @JoinColumn({ name: "medicoId" })
  medico!: Medico;

  @Column({ type: "datetime" })
  dataHora!: Date;

  @Column({ type: "enum", enum: StatusConsulta, default: StatusConsulta.AGENDADA })
  status!: StatusConsulta;

  @Column({ type: "enum", enum: Origem, default: Origem.PLATAFORMA })
  origem!: Origem;

  // Pedido do chatbot que deu origem a esta consulta (se houve)
  @ManyToOne(() => Pedido, { nullable: true })
  @JoinColumn({ name: "pedidoId" })
  pedido!: Pedido | null;

  @CreateDateColumn()
  criadoEm!: Date;

  @UpdateDateColumn()
  atualizadoEm!: Date;
}
