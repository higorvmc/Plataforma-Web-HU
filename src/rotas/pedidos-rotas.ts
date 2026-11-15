import { Router } from "express";
import {
  atualizarStatusPedido,
  listarPedidos,
  obterPedido,
} from "../controladores/pedidos-controlador";

export const pedidosRotas = Router();

pedidosRotas.get("/", listarPedidos);
pedidosRotas.get("/:id", obterPedido);
pedidosRotas.patch("/:id/status", atualizarStatusPedido);
