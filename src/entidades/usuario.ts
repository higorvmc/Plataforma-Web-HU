import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from "typeorm";
import { Perfil } from "./enumeracoes";

// Quem usa a plataforma: atendentes e chefe do ambulatório
@Entity()
export class Usuario {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: "varchar", length: 100 })
  nome!: string;

  @Column({ type: "varchar", length: 100, unique: true })
  email!: string;

  @Column({ type: "varchar", length: 11, unique: true })
  cpf!: string;

  // RN07: nunca guardamos a senha pura, só o hash (bcrypt).
  // select: false = o hash não vem nas consultas comuns.
  @Column({ type: "varchar", length: 100, select: false })
  senhaHash!: string;

  @Column({ type: "enum", enum: Perfil })
  perfil!: Perfil;

  @Column({ type: "boolean", default: true })
  ativo!: boolean;

  @CreateDateColumn()
  criadoEm!: Date;
}
