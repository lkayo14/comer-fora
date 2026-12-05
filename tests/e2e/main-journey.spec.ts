import { expect, test } from "@playwright/test";

/**
 * Jornada principal completa em viewport mobile (Pixel 7):
 * Home → Mood/Experiência (zero IA) → Busca em linguagem natural →
 * Filtros interpretados → Ajuste manual (zero IA) → Resultados →
 * Detalhes → Favoritar → Interesse em benefício → Intenção de reserva →
 * Reload confirmando persistência.
 */
test("jornada completa do consumidor com persistência após reload", async ({
  page,
}) => {
  let aiInterpretCalls = 0;
  page.on("request", (req) => {
    if (req.url().includes("/api/ai/interpret") && req.method() === "POST") {
      aiInterpretCalls += 1;
    }
  });

  // 1. Abrir Home
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Qual é o rolê de hoje?" })
  ).toBeVisible();
  await expect(
    page.getByText(/Protótipo independente para avaliação técnica/i)
  ).toBeVisible();

  // 2. Escolher um Mood e uma Experiência (não deve chamar a IA)
  await page.getByRole("button", { name: "Com a galera" }).click();
  await page.getByRole("link", { name: /Hambúrguer/i }).first().click();
  await expect(page).toHaveURL(/\/explore\?experience=hamburguer/);
  expect(aiInterpretCalls).toBe(0);

  // 3. Pesquisar em linguagem natural
  const searchInput = page.getByRole("textbox", {
    name: "Descreva o que você está procurando",
  });
  await searchInput.fill(
    "Quero sair com minha esposa hoje, em um lugar romântico, tranquilo e com algum desconto"
  );
  await page.getByRole("button", { name: /Descobrir/i }).click();

  // 4. Receber filtros interpretados na URL e resultados do catálogo
  await expect(page).toHaveURL(/\/explore\?.*occasion=date/, { timeout: 20_000 });
  expect(aiInterpretCalls).toBe(1);

  // 5. Alterar ordenação / filtro manualmente não deve chamar a IA novamente
  const sortSelect = page.getByLabel("Ordenar resultados");
  await sortSelect.selectOption("price_asc");
  await expect(page).toHaveURL(/sort=price_asc/);
  await sortSelect.selectOption("relevance");
  await expect(page).not.toHaveURL(/sort=price_asc/);
  expect(aiInterpretCalls).toBe(1);

  // 6. Abrir detalhes de um estabelecimento compatível com benefício e reserva demonstrativa
  const cardWithReservation = page
    .locator("article")
    .filter({ hasText: "Reserva demonstrativa" })
    .first();
  await cardWithReservation.getByRole("link", { name: "Ver detalhes" }).click();
  await expect(page).toHaveURL(/\/restaurants\//);

  // 7. Salvar favorito
  const favBtn = page.getByRole("button", { name: /Salvar .* nos favoritos/i });
  await favBtn.click();
  await expect(
    page.getByRole("button", { name: /Remover .* dos favoritos/i })
  ).toBeVisible();

  // 8. Registrar interesse em benefício demonstrativo
  const benefitBtn = page.getByRole("button", {
    name: /Tenho interesse neste benefício/i,
  });
  await benefitBtn.click();
  await expect(page.getByText("Interesse registrado")).toBeVisible();

  // 9. Registrar intenção demonstrativa de reserva
  await page
    .getByRole("button", { name: /Tenho interesse em reservar/i })
    .click();
  await expect(
    page.getByText(/Nenhuma reserva é feita e o estabelecimento não é notificado/i)
  ).toBeVisible();
  await page.getByRole("button", { name: "Registrar intenção" }).click();
  await expect(page.getByText("Intenção registrada")).toBeVisible();

  // 10. Recarregar a página e verificar persistência real no Supabase
  await page.reload();
  await expect(
    page.getByRole("button", { name: /Remover .* dos favoritos/i })
  ).toBeVisible();
  await expect(page.getByText("Interesse registrado")).toBeVisible();
  await expect(page.getByText("Intenção registrada")).toBeVisible();

  // Verificar também na tela de Favoritos
  await page.goto("/favorites");
  await expect(page.getByRole("link", { name: "Ver detalhes" }).first()).toBeVisible();
});
