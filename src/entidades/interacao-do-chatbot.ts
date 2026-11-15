import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from "typeorm";
import { Paciente } from "./paciente";

// RF19: registro das interações feitas pelo chatbot
@Entity()
export class InteracaoDoChatbot {
  @PrimaryGeneratedColumn()
  id!: number;

  @ManyToOne(() => Paciente, { nullable: true })
  @JoinColumn({ name: "pacienteCpf" })
  paciente!: Paciente | null;

  @Column({ type: "varchar", length: 20 })
  telefone!: string;

  @Column({ type: "text" })
  mensagem!: string;

  @Column({ type: "text", nullable: true })
  resposta!: string | null;

  @CreateDateColumn()
  criadoEm!: Date;
}
