// Visual and interaction regression suite. All Worker requests use in-memory D1.
// Optional: DESIGN_SCREENSHOTS=/path and AXE_CORE_PATH=/path/to/axe.min.js.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import { localWorker } from "./helpers/local-worker.mjs";
const { chromium } = createRequire(import.meta.url)("playwright");
const h = localWorker();
const admin = await h.account({ name: "Victor Velarian", role: "admin" });
const student = await h.account({ name: "Marina Velarian" });
// Reproduce the old saved hero that used to replace the new artwork after loading.
h.db.prepare("INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run("heroImage","/assets/academia-imperial.webp");
const curriculum = await (await h.request("/api/curriculum")).json();
for (const key of curriculum.keys.slice(0, 12))
  h.db
    .prepare("INSERT INTO student_progress VALUES(?,?,?)")
    .run(student.id, key, Date.now());
const browser = await chromium.launch({
  headless: true,
  ...(process.env.P1_CHROMIUM_PATH
    ? { executablePath: process.env.P1_CHROMIUM_PATH }
    : {}),
  args: ["--no-sandbox"],
});
let checks = 0;
let audits = 0;
function pass(name) {
  checks++;
  console.log("PASS", name);
}
const errors = [];
async function pageFor(account) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    reducedMotion: "reduce",
  });
  if (account)
    await context.addCookies([
      {
        name: account === admin ? "av_session" : "av_student",
        value: account.token,
        url: "https://academy.test",
      },
    ]);
  await context.route("**/*", async (route) => {
    const q = route.request();
    if (!q.url().startsWith("https://academy.test/")) return route.abort();
    const r = await h.fetch(
      new Request(q.url(), {
        method: q.method(),
        headers: q.headers(),
        body: ["GET", "HEAD"].includes(q.method()) ? undefined : q.postData(),
      }),
    );
    await route.fulfill({
      status: r.status,
      headers: Object.fromEntries(r.headers),
      body: Buffer.from(await r.arrayBuffer()),
    });
  });
  const page = await context.newPage();
  page.on("pageerror", (error) => errors.push(error.message));
  return page;
}
async function audit(page, name) {
  audits++;
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    true,
    name + " horizontal overflow",
  );
  if (process.env.AXE_CORE_PATH) {
    await page.addScriptTag({ path: process.env.AXE_CORE_PATH });
    const result = await page.evaluate(async () => {
      const r = await axe.run(document, {
        runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] },
      });
      return r.violations.map((v) => ({
        id: v.id,
        impact: v.impact,
        nodes: v.nodes.map((n) => n.target),
      }));
    });
    assert.deepEqual(result, [], name + " accessibility");
  }
}
async function screenshot(page, name) {
  if (!process.env.DESIGN_SCREENSHOTS) return;
  mkdirSync(process.env.DESIGN_SCREENSHOTS, { recursive: true });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: process.env.DESIGN_SCREENSHOTS + "/" + name + ".jpg",
    type: "jpeg",
    quality: 82,
    animations: "disabled",
  });
}
try {
  const home = await pageFor();
  await home.goto("https://academy.test/");
  await home.locator(".course button").first().waitFor();
  await home.waitForFunction(()=>getComputedStyle(document.querySelector('.hero-art')).backgroundImage.includes('campus-academia.webp'));
  await home.waitForFunction(()=>typeof updatePublic==='function');
  await home.evaluate(async()=>{await refreshPublic()});
  assert.match(await home.locator('.hero-art').evaluate(el=>getComputedStyle(el).backgroundImage),/campus-academia\.webp/);
  assert.equal(await home.locator('.hero-art').evaluate(el=>el.style.backgroundImage),'');
  const updateArt=await h.request('/api/admin/settings',{cookie:admin.cookie,method:'PUT',data:{campusHeroImage:'/assets/campus-reino.webp'}});
  assert.equal(updateArt.status,200);
  await home.evaluate(async()=>{await refreshPublic()});
  await home.waitForFunction(()=>getComputedStyle(document.querySelector('.hero-art')).backgroundImage.includes('campus-reino.webp'));
  assert.equal((await h.request('/api/admin/settings',{cookie:admin.cookie,method:'PUT',data:{campusHeroImage:''}})).status,200);
  await home.evaluate(async()=>{await refreshPublic()});
  await home.waitForFunction(()=>getComputedStyle(document.querySelector('.hero-art')).backgroundImage.includes('campus-academia.webp'));
  assert.equal(h.db.prepare("SELECT value FROM settings WHERE key='heroImage'").get().value,'/assets/academia-imperial.webp');
  assert.equal(await home.getByRole("heading",{name:"Seu próximo objetivo",exact:true}).count(),0);
  assert.equal(await home.locator("#comentarios").isVisible(),false);
  assert.equal(await home.locator("#studentCertificateTitle").isVisible(),false);
  await home.evaluate(()=>{
   const legacy=document.createElement('section');
   legacy.id='qa-legacy-recognition';
   const heading=document.createElement('h2');heading.textContent='Certificação e reconhecimento';
   legacy.append(heading);document.querySelector('main').append(legacy);
  });
  await home.locator('#qa-legacy-recognition').waitFor({state:'hidden'});
  assert.equal(await home.locator('#courseCards').isVisible(),true);
  await home.setViewportSize({width:1440,height:1000});
  assert.equal(await home.locator("body").evaluate(el=>getComputedStyle(el).backgroundColor),"rgb(24, 9, 13)");
  assert.equal(await home.locator("#nav").evaluate(el=>getComputedStyle(el).position),"fixed");
  assert.equal(await home.locator("#nav").isVisible(),true);
  await home.keyboard.press("Control+k");
  await home.waitForFunction(()=>document.activeElement?.id==="search");
  assert.equal(await home.locator('#nav a[href="#topicos"]').getAttribute("aria-current"),"location");
  await home.locator("#search").fill("sem-resultados-campus");
  await home.getByText("Nenhum tópico encontrado.",{exact:true}).waitFor();
  await home.locator("#search").fill("");
  await home.locator(".course button").first().waitFor();
  await home.locator('#nav a[href="#inicio"]').click();

  for (const [name, width] of [
    ["desktop", 1440],
    ["tablet-wide", 1024],
    ["mobile-compact", 360],
    ["tablet", 768],
    ["mobile", 390],
    ["small", 320],
  ]) {
    await home.setViewportSize({ width, height: width < 500 ? 844 : 1000 });
    await audit(home, "home " + name);
    if (name === "desktop" || name === "mobile")
      await screenshot(home, "academia-" + name);
  }
  await home.locator("#menu").click();
  assert.equal(
    await home.locator("#menu").getAttribute("aria-expanded"),
    "true",
  );
  await home.keyboard.press("Escape");
  assert.equal(
    await home.locator("#menu").getAttribute("aria-expanded"),
    "false",
  );
  await home.locator(".course button").first().click();
  await home.locator("#courseDialog").waitFor({ state: "visible" });
  await home.locator(".lesson-read-button").first().click();
  await home.locator(".article-body").waitFor();
  assert.equal(await home.locator("#courseTitle").count(), 1);
  await audit(home, "lesson modal");
  await home.locator("#closeDialog").click();
  pass(
    "public learning navigation, named lesson dialog, mobile menu and responsive layouts",
  );

  const studentPage = await pageFor(student);
  await studentPage.goto("https://academy.test/#minha-academia");
  await studentPage.locator("#studentDashboard").waitFor({ state: "visible" });
  assert.equal(await studentPage.locator('[data-student-view=trade]').count(), 0);
  assert.equal(await studentPage.locator('a[href*="banco.velarian.workers.dev"]').count(), 0);
  for (const width of [1440, 1024, 768, 390, 360, 320]) {
    await studentPage.setViewportSize({
      width,
      height: width < 500 ? 844 : 1000,
    });
    for (const name of [
      "study",
      "lessons",
      "progress",
      "certificate",
      "community",
      "account",
    ]) {
      await studentPage.locator("[data-student-view=" + name + "]").click();
      await audit(studentPage, "student " + name + " " + width);

    }
  }
  await studentPage.locator('[data-student-view=certificate]').click();
  assert.equal(await studentPage.locator('#studentCertificateTitle').isVisible(),true);
  await studentPage.locator('[data-student-view=community]').click();
  assert.equal(await studentPage.locator('#studentViewCommunity #comentarios').isVisible(),true);
  await studentPage.locator('#studentCommentBody').fill('Comentário de teste da comunidade 2.2.1');
  const posted=studentPage.waitForResponse(r=>r.url().endsWith('/api/student/comments')&&r.request().method()==='POST');
  await studentPage.locator('#studentCommentForm button[type=submit]').click();
  assert.equal((await posted).ok(),true);
  await studentPage.locator('#commentList').getByText('Comentário de teste da comunidade 2.2.1',{exact:true}).waitFor();
  await studentPage.locator("[data-student-view=study]").click();
  await studentPage.locator("[data-student-view=study]").focus();
  await studentPage.keyboard.press("ArrowRight");
  assert.equal(
    await studentPage
      .locator("[data-student-view=lessons]")
      .getAttribute("aria-selected"),
    "true",
  );
  assert.equal(
    await studentPage.locator("#studentHubCertificate").isVisible(),
    false,
  );
  await studentPage.locator("[data-student-view=study]").click();
  await studentPage.locator("[data-student-view=lessons]").click();
  const before = h.db
    .prepare("SELECT COUNT(*) n FROM student_progress WHERE user_id=?")
    .get(student.id).n;
  const response = studentPage.waitForResponse(
    (r) =>
      r.url().endsWith("/api/student/progress") &&
      r.request().method() === "POST",
  );
  await studentPage.locator(".student-lesson input").first().uncheck();
  assert.equal((await response).status(), 200);
  await studentPage.waitForFunction(
    (n) =>
      document.getElementById("studentDoneCount").textContent === String(n),
    before - 1,
  );
  assert.equal(
    h.db
      .prepare("SELECT COUNT(*) n FROM student_progress WHERE user_id=?")
      .get(student.id).n,
    before - 1,
  );
  assert.notEqual(
    await studentPage.locator(".student-track").getAttribute("aria-valuenow"),
    "0",
  );
  for (const [name, width] of [
    ["desktop", 1440],
    ["tablet-wide", 1024],
    ["mobile-compact", 360],
    ["mobile", 390],
  ]) {
    await studentPage.setViewportSize({
      width,
      height: width < 500 ? 844 : 1000,
    });
    await screenshot(studentPage, "aluno-" + name);
  }
  pass(
    "student dashboard tabs, keyboard selection, single certificate action and persisted progress",
  );

  const calculators = await pageFor();
  await calculators.goto("https://academy.test/ferramentas");
  await calculators.locator(".calc-tool").first().waitFor();
  for (let index = 0; index < 8; index++) {
    await calculators.locator(".calc-tool").nth(index).click();
    await calculators
      .getByRole("button", { name: "Calcular resultado", exact: true })
      .click();
    assert.equal(await calculators.locator(".calc-error").innerText(), "");
    assert.ok((await calculators.locator(".calc-results dd").count()) > 0);
    await calculators
      .getByRole("button", { name: "Limpar", exact: true })
      .click();
    assert.equal(await calculators.locator(".calc-results dd").count(), 0);
  }
  await calculators.locator(".calc-tool").first().click();
  await calculators.locator(".calc-tool").first().focus();
  await calculators.keyboard.press("End");
  assert.equal(
    await calculators
      .locator(".calc-tool")
      .last()
      .evaluate((node) => node === document.activeElement),
    true,
  );
  await calculators.keyboard.press("Enter");
  await calculators
    .getByRole("searchbox", { name: "Buscar calculadora" })
    .fill("exercito");
  assert.equal(await calculators.locator(".calc-tool").count(), 1);
  assert.match(
    await calculators.locator(".calc-form h3").innerText(),
    /exército/,
  );
  await calculators
    .getByRole("searchbox", { name: "Buscar calculadora" })
    .fill("sem-resultados-qa");
  assert.equal(await calculators.locator(".calc-tool").count(), 0);
  await calculators
    .getByRole("searchbox", { name: "Buscar calculadora" })
    .fill("");
  for (const width of [1440, 1024, 768, 390, 360, 320]) {
    await calculators.setViewportSize({
      width,
      height: width < 500 ? 844 : 1000,
    });
    await audit(calculators, "calculators " + width);
    if (width === 390) {
      await calculators.locator(".calc-toggle").click();
      await calculators.locator(".calc-tool").nth(1).click();
      assert.equal(
        await calculators.locator(".calc-toggle").getAttribute("aria-expanded"),
        "false",
      );
    }
  }
  await calculators.setViewportSize({ width: 1440, height: 1000 });
  await calculators.locator(".calc-tool").first().click();
  await calculators
    .getByRole("button", { name: "Calcular resultado", exact: true })
    .click();
  for (const [name, width] of [
    ["desktop", 1440],
    ["tablet-wide", 1024],
    ["mobile-compact", 360],
    ["mobile", 390],
  ]) {
    await calculators.setViewportSize({
      width,
      height: width < 500 ? 844 : 1000,
    });
    await screenshot(calculators, "calculadoras-" + name);
  }
  pass(
    "eight calculators calculate/reset, accent-insensitive search, empty state and keyboard/mobile selection",
  );

  const adminPage = await pageFor(admin);
  await adminPage.goto("https://academy.test/admin#admin");
  await adminPage.locator("#admin").waitFor({ state: "visible" });
  assert.equal(
    await adminPage.locator("[data-tab=certificateTemplate]").count(),
    0,
  );
  assert.equal(await adminPage.locator(".admin-nav-group").count(), 6);
  await adminPage.locator('.admin-sidebar [data-tab=pages]').click();
  await adminPage.locator('input[name=campusHeroImage]').waitFor({state:'visible'});
  assert.equal(await adminPage.locator('input[name=campusHeroImage]').inputValue(),'/assets/campus-academia.webp');
  for (const tab of [
    "overview",
    "pages",
    "topics",
    "students",
    "comments",
    "notices",
    "suggestions",
    "media",
    "sponsors",
    "reports",
    "history",
    "general",
  ]) {
    await adminPage.locator(".admin-sidebar [data-tab=" + tab + "]").click();
    await adminPage.waitForTimeout(30);
    await audit(adminPage, "admin " + tab);
    if (["pages", "reports"].includes(tab)) {
      await adminPage.evaluate(() => window.scrollTo(0, 0));
      await screenshot(adminPage, "admin-" + tab + "-desktop");
    }
  }
  for (const width of [1024, 768, 390, 360, 320]) {
    await adminPage.setViewportSize({ width, height: 900 });
    for (const tab of [
      "overview",
      "pages",
      "topics",
      "students",
      "comments",
      "notices",
      "suggestions",
      "media",
      "sponsors",
      "reports",
      "history",
      "general",
    ]) {
      const adminMenu = adminPage.locator("#adminMobileMenu");
      if (await adminMenu.isVisible()) await adminMenu.click();
      await adminPage
        .locator('.admin-sidebar [data-tab="' + tab + '"]')
        .click();
      await adminPage.waitForTimeout(30);
      await audit(adminPage, "admin " + tab + " " + width);
    }
  }
  await adminPage.setViewportSize({ width: 1440, height: 1000 });
  await adminPage.locator("#manageAdministratorsTab").click();
  await adminPage.locator("#adminAdministrators").waitFor({ state: "visible" });
  await audit(adminPage, "admin permissions");
  await adminPage.locator("[data-tab=overview]").click();
  for (const [name, width] of [
    ["desktop", 1440],
    ["tablet-wide", 1024],
    ["mobile-compact", 360],
    ["tablet", 768],
    ["mobile", 390],
    ["small", 320],
  ]) {
    await adminPage.setViewportSize({
      width,
      height: width < 500 ? 844 : 1000,
    });
    await audit(adminPage, "admin " + name);
    if (name === "desktop" || name === "mobile")
      await screenshot(adminPage, "admin-" + name);
  }
  await adminPage.locator("#adminMobileMenu").click();
  assert.equal(
    await adminPage.locator("#adminMobileMenu").getAttribute("aria-expanded"),
    "true",
  );
  assert.equal(
    await adminPage
      .locator("#adminNavClose")
      .evaluate((node) => node === document.activeElement),
    true,
  );
  await adminPage.keyboard.press("Shift+Tab");
  assert.equal(
    await adminPage
      .locator(".admin-sidebar-foot button")
      .evaluate((node) => node === document.activeElement),
    true,
  );
  await adminPage.keyboard.press("Escape");
  assert.equal(
    await adminPage.locator("#adminMobileMenu").getAttribute("aria-expanded"),
    "false",
  );
  await adminPage.locator("#adminMobileMenu").click();
  await adminPage.locator("[data-tab=reports]").click();
  assert.equal(
    await adminPage.locator("#adminMobileMenu").getAttribute("aria-expanded"),
    "false",
  );
  assert.equal(await adminPage.locator("#adminHub").isVisible(), true);
  pass(
    "served administrative HTML, all grouped tools, reports, responsive drawer and keyboard focus trap",
  );
  assert.equal((await h.request('/api/admin/academic/finance',{
    cookie:admin.cookie,method:'POST',data:{action:'policy',exams:true,grants:true,paused:false,
      budget:5000000,nationality:'all',funding:'QA',regulation:'QA fictício',reason:'Teste'},
  })).status,200);
  await studentPage.reload();
  await studentPage.locator('[data-student-view=exam]').click();
  await studentPage.getByRole('heading',{name:'Avaliação final',exact:true}).waitFor();
  await audit(studentPage,'activated assessment');
  await studentPage.locator('[data-student-view=grant]').click();
  await studentPage.getByText('Nenhuma bolsa autorizada.').waitFor();
  await audit(studentPage,'activated scholarships');
  await adminPage.setViewportSize({width:1440,height:1000});
  await adminPage.locator('[data-tab=academicExams]').click();
  await adminPage.getByRole('heading',{name:'Banco privado de questões'}).waitFor();
  await audit(adminPage,'academic exam administration');
  const privateDraft={lesson:curriculum.keys[0],prompt:'Questão fictícia para teste de importação',answer:'Resposta fictícia',source:'Teste local',difficulty:'basic',active:true,reviewed:true};
  await adminPage.getByLabel('Arquivo JSON de questões').setInputFiles({
    name:'questoes-ficticias.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({items:[
      {payload:privateDraft},{payload:privateDraft},{payload:{...privateDraft,lesson:'t99-l99'}},{payload:{...privateDraft,answer:''}}
    ]}))
  });
  await adminPage.getByRole('button',{name:'Conferir arquivo'}).click();
  await adminPage.getByText('1 aptas para cadastro; 1 aulas não publicadas; 1 duplicadas; 1 inválidas.',{exact:false}).waitFor();
  await adminPage.getByRole('button',{name:'Importar rascunhos'}).click();
  await adminPage.getByText('Importação concluída: 1 cadastradas como inativas; 0 ignoradas.',{exact:false}).waitFor();
  const imported=(await (await h.request('/api/admin/academic/questions',{cookie:admin.cookie})).json()).items;
  assert.equal(imported.filter(q=>q.prompt===privateDraft.prompt).length,1);
  assert.equal(imported.find(q=>q.prompt===privateDraft.prompt).active,0);
  await adminPage.getByRole('button',{name:'Conferir arquivo'}).click();
  await adminPage.getByText('0 aptas para cadastro; 1 aulas não publicadas; 2 duplicadas; 1 inválidas.',{exact:false}).waitFor();
  assert.equal(await adminPage.getByRole('button',{name:'Importar rascunhos'}).isDisabled(),true);
  pass('private JSON import validates catalog, skips duplicates and never activates questions');

  await screenshot(adminPage,'admin-avaliacoes-desktop');
  await adminPage.locator('[data-tab=academicFinance]').click();
  await adminPage.getByRole('heading',{name:'Orçamento e acompanhamento'}).waitFor();
  await audit(adminPage,'academic finance administration');
  await screenshot(adminPage,'admin-bolsas-desktop');
  pass('program activation exposes private student and administration panels');
  assert.deepEqual(errors, []);
  pass("no uncaught JavaScript errors across the three applications");
  console.log(
    `${checks} design browser groups passed; ${audits} responsive/accessibility states checked`,
  );
} finally {
  await browser.close();
  h.db.close();
}
