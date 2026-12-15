import assert from "node:assert/strict";
import { test } from "node:test";
import { DeclineOrderUsecase } from "./declineOrder.usecase";

async function recusar(order: Record<string, unknown>) {
  const envios: string[] = [];
  const toutbox = (operacao: string): any => ({
    sendOccurrence: async () => {
      envios.push(operacao);
      return { data: { error: null } };
    },
  });

  await new DeclineOrderUsecase(
    {
      findDeclinedOrders: async () => [{ id: 1, ...order }],
      updateDeclinedStatus: async () => {},
    } as any,
    { insertLog: async () => 1 } as any,
    { "VIVO B2B": toutbox("B2B"), "VIVO B2C": toutbox("B2C") },
    { getTrackingNumber: async () => ({ codigoRastreio: "RASTREIO" }) } as any,
  ).execute();

  return envios;
}

test("recusa de pedido B2C com letra no número vai como B2C", async () => {
  assert.deepEqual(
    await recusar({
      numeroPedido: "B-1234567890-NX",
      codigoUnico: "B-1234567890-NX",
      tipoOperacao: "b2c",
    }),
    ["B2C"],
  );
});

test("recusa de pedido B2B com número sem letra vai como B2B", async () => {
  assert.deepEqual(
    await recusar({
      numeroPedido: "00000001",
      codigoUnico: "INC00000001_00000001_CN",
      tipoOperacao: "b2b",
    }),
    ["B2B"],
  );
});
