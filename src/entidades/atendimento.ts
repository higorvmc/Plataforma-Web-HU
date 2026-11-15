import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from "typeorm";
import { StatusAtendimento } from "./enumeracoes";
import { Paciente } from "./paciente";
import { Usuario } from "./usuario";

// RF18: conversas que o chatbot encaminha para um funcionário
@Entity()
export class Atendimento {
  @PrimaryGeneratedColumn()
  id!: number;

  @ManyToOne(() => Paciente, { nullable: true })
  @JoinColumn({ name: "pacienteCpf" })
  paciente!: Paciente | null;

  @Column({ type: "varchar", length: 20 })
  telefone!: string;

  @Column({ type: "text" })
  motivo!: string;

  @Column({ type: "enum", enum: StatusAtendimento, default: StatusAtendimento.ABERTO })
  status!: StatusAtendimento;

  @ManyToOne(() => Usuario, { nullable: true })
  @JoinColumn({ name: "atendenteId" })
  atendente!: Usuario | null;

  @CreateDateColumn()
  criadoEm!: Date;

  @Column({ type: "datetime", nullable: true })
  encerradoEm!: Date | null;
}
