import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from "typeorm";
import { Origem } from "./enumeracoes";
import { Consulta } from "./consulta";
import { Pedido } from "./pedido";
import { Atendimento } from "./atendimento";
import { Usuario } from "./usuario";

// RF11 e RN05: registro de tudo que acontece (agendou, confirmou, cancelou...)
@Entity()
export class Historico {
  @PrimaryGeneratedColumn()
  id!: number;

  @ManyToOne(() => Consulta, { nullable: true })
  @JoinColumn({ name: "consultaId" })
  consulta!: Consulta | null;

  @ManyToOne(() => Pedido, { nullable: true })
  @JoinColumn({ name: "pedidoId" })
  pedido!: Pedido | null;

  @ManyToOne(() => Atendimento, { nullable: true })
  @JoinColumn({ name: "atendimentoId" })
  atendimento!: Atendimento | null;

  // exemplos: "PEDIDO_RECEBIDO", "CONSULTA_AGENDADA", "CONSULTA_CANCELADA"
  @Column({ type: "varchar", length: 50 })
  acao!: string;

  @Column({ type: "text", nullable: true })
  detalhes!: string | null;

  // Quem fez; fica vazio quando foi o chatbot
  @ManyToOne(() => Usuario, { nullable: true })
  @JoinColumn({ name: "usuarioId" })
  usuario!: Usuario | null;

  @Column({ type: "enum", enum: Origem })
  origem!: Origem;

  @CreateDateColumn()
  criadoEm!: Date;
}
