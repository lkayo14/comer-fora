import { describe, expect, it } from "vitest";
import { createReservationIntentSchema } from "./interaction";

describe("createReservationIntentSchema", () => {
  const fixedNow = new Date("2026-12-05T15:00:00Z"); // 2026-12-05 em America/Sao_Paulo
  const schema = createReservationIntentSchema(fixedNow);

  it("aceita intenção válida dentro da janela de hoje a +30 dias", () => {
    const parsed = schema.safeParse({
      restaurantId: "11111111-1111-4111-8111-000000000001",
      partySize: 2,
      desiredDate: "2026-12-05",
      period: "dinner",
    });
    expect(parsed.success).toBe(true);
  });

  it("rejeita data no passado, data além de 30 dias e quantidade fora de 1..20", () => {
    expect(
      schema.safeParse({
        restaurantId: "11111111-1111-4111-8111-000000000001",
        partySize: 2,
        desiredDate: "2026-12-04",
        period: "dinner",
      }).success
    ).toBe(false);

    expect(
      schema.safeParse({
        restaurantId: "11111111-1111-4111-8111-000000000001",
        partySize: 2,
        desiredDate: "2027-01-10",
        period: "lunch",
      }).success
    ).toBe(false);

    expect(
      schema.safeParse({
        restaurantId: "11111111-1111-4111-8111-000000000001",
        partySize: 25,
        desiredDate: "2026-12-06",
        period: "lunch",
      }).success
    ).toBe(false);
  });
});
