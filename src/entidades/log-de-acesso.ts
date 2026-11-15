import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from "typeorm";
import { Usuario } from "./usuario";

// RF15: quem entrou na plataforma e quando
@Entity()
export class LogDeAcesso {
  @PrimaryGeneratedColumn()
  id!: number;

  @ManyToOne(() => Usuario, { nullable: false })
  @JoinColumn({ name: "usuarioId" })
  usuario!: Usuario;

  @Column({ type: "varchar", length: 45, nullable: true })
  ip!: string | null;

  @CreateDateColumn()
  criadoEm!: Date;
}
