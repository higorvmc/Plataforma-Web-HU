import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from "typeorm";
import { Origem, StatusPedido, TipoPedido } from "./enumeracoes";
import { Paciente } from "./paciente";
import { Usuario } from "./usuario";

// O que o paciente pediu pelo chatbot. O chatbot guarda texto livre,
// então aqui ficam os textos como foram digitados (campos "...Informado")
// e o atendente interpreta e cria a Consulta correspondente.
@Entity()
export class Pedido {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: "enum", enum: TipoPedido })
  tipo!: TipoPedido;

  @Column({ type: "enum", enum: StatusPedido, default: StatusPedido.PENDENTE })
  status!: StatusPedido;

  @Column({ type: "enum", enum: Origem, default: Origem.CHATBOT })
  origem!: Origem;

  // Número do WhatsApp de quem pediu
  @Column({ type: "varchar", length: 20 })
  telefone!: string;

  // CPF como o paciente digitou (o chatbot não valida)
  @Column({ type: "varchar", length: 30 })
  cpfInformado!: string;

  // Preenchido quando o CPF bate com um paciente cadastrado
  @ManyToOne(() => Paciente, { nullable: true })
  @JoinColumn({ name: "pacienteCpf" })
  paciente!: Paciente | null;

  @Column({ type: "varchar", length: 100, nullable: true })
  especialidadeInformada!: string | null;

  @Column({ type: "varchar", length: 100, nullable: true })
  medicoInformado!: string | null;

  @Column({ type: "varchar", length: 100, nullable: true })
  dataPreferencia!: string | null;

  // Texto livre extra (ex.: qual consulta cancelar)
  @Column({ type: "text", nullable: true })
  detalhe!: string | null;

  // Evita importar o mesmo pedido do chatbot duas vezes
  @Column({ type: "varchar", length: 120, nullable: true, unique: true })
  chaveImportacao!: string | null;

  @ManyToOne(() => Usuario, { nullable: true })
  @JoinColumn({ name: "atendidoPorId" })
  atendidoPor!: Usuario | null;

  @CreateDateColumn()
  criadoEm!: Date;

  @UpdateDateColumn()
  atualizadoEm!: Date;
}
