import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from "typeorm";
import { Especialidade } from "./especialidade";

@Entity()
export class Medico {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: "varchar", length: 100 })
  nome!: string;

  @ManyToOne(() => Especialidade, { nullable: false })
  @JoinColumn({ name: "especialidadeId" })
  especialidade!: Especialidade;
}
