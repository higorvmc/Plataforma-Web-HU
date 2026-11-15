import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from "typeorm";
import { Usuario } from "./usuario";

// RF03: cada pedido de "esqueci minha senha" vira uma linha aqui.
// Guardamos só o hash do token (como a senha): quem ler o banco não consegue usar o link.
@Entity()
export class RedefinicaoDeSenha {
  @PrimaryGeneratedColumn()
  id!: number;

  @ManyToOne(() => Usuario, { nullable: false })
  @JoinColumn({ name: "usuarioId" })
  usuario!: Usuario;

  @Column({ type: "varchar", length: 64, unique: true })
  tokenHash!: string;

  @Column({ type: "datetime" })
  expiraEm!: Date;

  // Preenchido quando o link é usado (ou substituído por um pedido mais novo)
  @Column({ type: "datetime", nullable: true })
  usadoEm!: Date | null;

  @CreateDateColumn()
  criadoEm!: Date;
}
