import assert from "node:assert/strict";
import { test } from "node:test";
import { SendOrderHistoryUsecase } from "./sendOrderHistory.usecase";

async function enviar(numero_ba: string, sigla: string) {
  const envios: { operacao: string; evento: any }[] = [];
  const agendamentos: string[] = [];
  const toutbox = (operacao: string): any => ({
    sendOccurrence: async ({ eventsData }: any) => {
      envios.push({ operacao, evento: eventsData[0] });
      return { data: { error: null } };
    },
    scheduleOrder: async () => {
      agendamentos.push(operacao);
      return { data: { error: null } };
    },
  });
  const ocorrencia = {
    _id: 1,
    numero_ba,
    sigla,
    codigo_telefonica: "31",
    data_criacao: Date.now(),
    data_agendamento: Date.now(),
  };

  await new SendOrderHistoryUsecase(
    {
      listLatestOrdersHistories: async () => [ocorrencia],
      syncLog: async () => {},
      increaseRetryCount: async () => {},
    } as any,
    {
      getLogByNumeroBaAndStatus: async () => null,
      insertLog: async () => 1,
    } as any,
    {} as any,
    {} as any,
    {} as any,
    { "VIVO B2B": toutbox("B2B"), "VIVO B2C": toutbox("B2C") },
    { getTrackingNumber: async () => ({ codigoRastreio: "RASTREIO" }) } as any,
  ).execute();

  return { envios, agendamentos };
}

for (const ba of ["B-1234567890-NX", "Piloto_teste_1", "1234567890-NX"]) {
  test(`${ba} com operadora B2C agenda e envia como B2C pelo orderId`, async () => {
    const { envios, agendamentos } = await enviar(ba, "VIVO B2C");
    assert.deepEqual(agendamentos, ["B2C"]);
    assert.equal(envios.length, 1);
    assert.equal(envios[0].operacao, "B2C");
    assert.equal(envios[0].evento.orderId, ba);
  });
}

test("ordem com operadora B2B envia pelo código de rastreio, sem agendar", async () => {
  const { envios, agendamentos } = await enviar(
    "RET00_000001_00000001_CN",
    "VIVO B2B",
  );
  assert.deepEqual(agendamentos, []);
  assert.equal(envios.length, 1);
  assert.equal(envios[0].operacao, "B2B");
  assert.equal(envios[0].evento.trackingNumber, "RASTREIO");
});
