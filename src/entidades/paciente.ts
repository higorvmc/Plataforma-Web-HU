import { Entity, PrimaryColumn, Column, CreateDateColumn } from "typeorm";

@Entity()
export class Paciente {
  // RN02: o CPF é único, então ele é a chave primária
  @PrimaryColumn({ type: "varchar", length: 11 })
  cpf!: string;

  @Column({ type: "varchar", length: 150 })
  nome!: string;

  // Número do WhatsApp, só dígitos com DDI (ex.: 5567999999999)
  @Column({ type: "varchar", length: 20 })
  telefone!: string;

  @CreateDateColumn()
  criadoEm!: Date;
}
