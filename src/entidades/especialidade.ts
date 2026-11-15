import { Entity, PrimaryGeneratedColumn, Column } from "typeorm";

@Entity()
export class Especialidade {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: "varchar", length: 100 })
  nome!: string;
}
