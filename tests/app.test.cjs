// Executar com Node e Playwright. Veja README.md para configurar o navegador.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const XLSX = require('../js/vendor/xlsx.full.min.js');
const root = path.resolve(__dirname, '..');
const source = JSON.parse(fs.readFileSync(path.join(root, 'data/teba-save-inicial.json'), 'utf8'));
const output = fs.mkdtempSync(path.join(os.tmpdir(), 'teba-test-'));

(async () => {
    const browser = await chromium.launch({ headless: true, ...(process.env.BROWSER_PATH ? { executablePath: process.env.BROWSER_PATH } : {}) });
    const errors = [];
    const checks = [];
    try {
        async function open(raw, blockedStorage = false) {
            const context = await browser.newContext({ viewport: { width: 1280, height: 950 }, timezoneId: 'America/Sao_Paulo' });
            const page = await context.newPage();
            page.setDefaultTimeout(8000);
            page.on('pageerror', error => errors.push(error.message));
            page.on('dialog', dialog => dialog.accept());
            await page.route(/^https?:/, route => route.abort()); // Todas as funções devem funcionar offline.
            if (blockedStorage) await page.addInitScript(() => {
                Storage.prototype.setItem = () => { throw new DOMException('Sem espaço', 'QuotaExceededError'); };
            });
            if (raw !== undefined) await page.addInitScript(value => {
                if (!sessionStorage.getItem('test-seeded')) {
                    localStorage.setItem('teba-rotina-data', value);
                    sessionStorage.setItem('test-seeded', '1');
                }
            }, raw);
            await page.goto(pathToFileURL(path.join(root, 'index.html')).href);
            return page;
        }
        const page = await open();
        const state = () => page.evaluate(() => JSON.parse(JSON.stringify(S)));
        const nav = tab => page.click(`[data-t="${tab}"]`);
        async function menu(action) { await page.click('[data-action="abrir-menu"]'); await page.click(`[data-action="${action}"]`); }
        async function addSession(subject, mins, date) {
            await menu('nova-sessao');
            await page.selectOption('#ss-s', subject); await page.fill('#ss-m', String(mins));
            if (date) await page.fill('#ss-d', date);
            await page.click('#m-asess .btn-pk');
        }
        assert.equal(await page.locator('#login-screen, #import-btn, input[type="file"]').count(), 0);
        assert.match(await page.locator('.titles p').textContent(), /consistência \+ foco nas prioridades/);
        assert.deepEqual((await state()).topics, source.topics);
        assert.equal((await state()).subjects.length, 18);
        assert.deepEqual((await state()).weekly, {
            1: ['s7', 's1', 's5', 's4', 's8'], 2: ['s4', 's1', 's5'], 3: ['s3', 's2', 's1', 's9'],
            4: ['s8', 's7', 's10', 's2', 's3'], 5: ['s6', 's7', 's3', 's4', 's5', 's11'],
            6: ['design-projetual', 'design-estetica', 'design-expressao', 'artes', 'simulado'],
            0: ['design-projetual', 'design-estetica', 'design-expressao', 'artes', 'simulado']
        });
        checks.push('Entrada automática, JSON original e plano exato dos sete dias');
        await page.evaluate(() => { now = () => new Date(2026, 8, 13, 12); rHoje(); });
        assert.match(await page.locator('#p-hoje').textContent(), /Pensamento projetual/);
        await page.evaluate(() => { now = () => new Date(); });
        await nav('semana');
        assert.match(await page.locator('.wd').last().textContent(), /Simulado/);
        await page.getByRole('button', { name: 'Editar Segunda', exact: true }).click();
        await page.locator('#week-subjects input[value="s7"]').uncheck();
        await page.click('[data-action="salvar-semana"]');
        await page.reload();
        assert.ok(!(await state()).weekly[1].includes('s7'));
        checks.push('Domingo com estudo e edição semanal persistente');

        await menu('nova-tarefa'); await page.fill('#tk-n', 'Revisar a semana'); await page.click('[data-action="adicionar-tarefa"]');
        await menu('nova-prova'); await page.fill('#ex-n', 'Simulado de revisão'); await page.fill('#ex-d', '2026-10-15'); await page.click('[data-action="adicionar-prova"]');
        await menu('novo-topico'); await page.fill('#tp-n', 'Funções & aplicações <teste>'); await page.click('[data-action="adicionar-topico"]');
        await menu('nova-materia-dificil'); await page.fill('#ds-n', 'Revisão de cálculo'); await page.click('[data-action="adicionar-materia-dificil"]');
        await menu('nova-dificuldade'); await page.fill('#de-t', 'Praticar exercícios'); await page.click('[data-action="adicionar-dificuldade"]');
        await nav('hoje'); await page.fill('#dn', 'Plano de amanhã\nRevisar química');
        await page.reload();
        let saved = await state();
        assert.equal(saved.tasks.length, 1); assert.equal(saved.exams.length, 1); assert.equal(saved.topics.length, 68);
        assert.equal(saved.difEntries.length, 1); assert.ok(Object.values(saved.notes).includes('Plano de amanhã\nRevisar química'));
        checks.push('Tópicos, tarefas, provas, dificuldades e notas salvos');

        await addSession('s1', 30);
        await addSession('design-projetual', 45);
        await nav('agenda');
        await page.locator('#p-agenda button[title="Editar"]').first().click();
        await page.fill('#ss-m', '60'); await page.fill('#ss-d', '2026-09-08'); await page.click('#m-asess .btn-pk');
        assert.equal((await state()).sessions.length, 2);
        assert.equal((await state()).sessions[1].date, '2026-09-08');
        assert.equal((await state()).sessions[1].mins, 60);
        // Cancelar uma edição não pode converter a próxima criação em edição.
        await page.locator('#p-agenda button[title="Editar"]').first().click(); await page.click('[data-action="fechar-sessao"]');
        await addSession('s1', 15);
        assert.equal((await state()).sessions.length, 3);
        await menu('nova-sessao'); await page.fill('#ss-m', '-5'); await page.click('#m-asess .btn-pk');
        assert.equal((await state()).sessions.length, 3); await page.click('[data-action="fechar-sessao"]');
        await nav('progresso');
        assert.match(await page.locator('.area-card').first().textContent(), /45m/);
        assert.match(await page.locator('.area-card').last().textContent(), /1h/);
        for (const area of ['mediciner', 'interior']) {
            await page.locator(`.area-card[onclick="setProgressArea('${area}')"]`).click();
            for (const view of ['dia', 'semana', 'mes', 'hist']) {
                await page.locator(`button[onclick="setPV('${view}')"]`).click();
                assert.equal(await page.evaluate(() => progressSessions().every(session => sub(session.sId).area === (window._area || 'mediciner'))), true);
            }
        }
        checks.push('Sessões, edição de data, cancelamento, validação e progresso por área');

        const firstSemester = (await state()).id;
        await page.click('[data-action="novo-semestre"]'); await page.fill('#semester-name', '2027 · 1º semestre');
        await page.click('#semester-form button[type="submit"]');
        assert.equal((await state()).subjects.length, 0); assert.equal((await state()).sessions.length, 0);
        await menu('nova-materia'); await page.fill('#sb-n', 'Projeto & iluminação <avançado>');
        await page.selectOption('#sb-area', 'interior'); await page.locator('#sb-days input[value="0"]').check();
        await page.click('[data-action="adicionar-materia"]');
        saved = await state();
        const subjectId = saved.subjects[0].id;
        const secondSemester = saved.id;
        assert.deepEqual(saved.weekly[0], [subjectId]);
        await nav('materias'); await page.locator(`#ms-${subjectId} .sh`).click();
        await page.locator(`#ms-${subjectId} button`).filter({ hasText: 'EDITAR' }).click();
        await page.fill('#sb-n', 'Iluminação'); await page.click('[data-action="adicionar-materia"]');
        await addSession(subjectId, 50);
        await nav('materias'); await page.locator(`#ms-${subjectId} .sh`).click();
        await page.locator(`#ms-${subjectId} button`).filter({ hasText: 'RETIRAR' }).click();
        saved = await state();
        assert.equal(saved.subjects.length, 0); assert.equal(saved.archivedSubjects.length, 1);
        assert.equal(saved.sessions.length, 1); assert.equal(saved.weekly[0].length, 0);
        await nav('progresso'); assert.match(await page.locator('.area-card').last().textContent(), /50m/);
        await nav('materias'); await page.locator('details summary').click();
        await page.getByRole('button', { name: 'RESTAURAR', exact: true }).click();
        await page.locator('#sb-days input[value="6"]').check(); await page.click('[data-action="adicionar-materia"]');
        await page.reload();
        assert.equal((await state()).id, secondSemester); assert.equal((await state()).subjects[0].name, 'Iluminação');
        await page.selectOption('#semester-select', firstSemester);
        assert.equal((await state()).sessions.length, 3); assert.equal((await state()).topics.length, 68);
        checks.push('Semestres isolados, edição, retirada, restauração e histórico preservado');

        await page.click('[data-action="novo-semestre"]'); await page.fill('#semester-name', '2027 · 2º semestre');
        await page.check('#semester-copy'); await page.click('#semester-form button[type="submit"]');
        saved = await state(); assert.equal(saved.subjects.length, 18); assert.equal(saved.topics.length, 0);
        assert.equal(saved.sessions.length, 0); assert.ok(!saved.weekly[1].includes('s7'));
        await page.click('[data-action="editar-semestre"]'); await page.fill('#semester-rename', 'Etapa seguinte'); await page.click('#rename-form button');
        assert.equal((await state()).name, 'Etapa seguinte');
        await page.selectOption('#semester-select', firstSemester);
        checks.push('Reutilizar matérias sem copiar registros e renomear semestre');

        for (const [action, extension] of [['exportar-json', 'json'], ['exportar-csv', 'csv'], ['exportar-excel', 'xlsx']]) {
            await page.click('#export-btn');
            const downloadPromise = page.waitForEvent('download');
            await page.click(`[data-action="${action}"]`);
            const download = await downloadPromise;
            await download.saveAs(path.join(output, `export.${extension}`));
        }
        const json = JSON.parse(fs.readFileSync(path.join(output, 'export.json'), 'utf8'));
        assert.equal(json.semesters.length, 3);
        assert.equal(json.semesters[0].sessions.length, 3);
        const csv = fs.readFileSync(path.join(output, 'export.csv'), 'utf8');
        assert.equal(csv.charCodeAt(0), 0xFEFF); assert.ok(csv.includes('Iluminação')); assert.ok(csv.includes('Plano de amanhã\nRevisar química'));
        const workbook = XLSX.read(fs.readFileSync(path.join(output, 'export.xlsx')), { type: 'buffer' });
        assert.ok(workbook.SheetNames.includes('Dificuldades'));
        const sessions = XLSX.utils.sheet_to_json(workbook.Sheets['Sessões']);
        assert.equal(sessions.reduce((sum, row) => sum + row.Minutos, 0), 155);
        assert.equal(XLSX.utils.sheet_to_json(workbook.Sheets.Semestres).length, 3);
        assert.equal(await page.evaluate(() => csvCell('=SUM(A1)')), '"\'=SUM(A1)"');
        checks.push('Downloads JSON, CSV UTF-8 e XLSX lidos com todos os semestres e minutos corretos');

        for (const width of [1280, 375]) {
            await page.setViewportSize({ width, height: 900 });
            for (const tab of ['hoje', 'semana', 'mes', 'materias', 'dificuldades', 'agenda', 'progresso']) {
                await nav(tab);
                assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `Overflow em ${tab}, ${width}px`);
            }
            await nav('progresso'); await page.screenshot({ path: path.join(output, `progresso-${width}.png`), fullPage: true, animations: 'disabled' });
            await nav('semana'); await page.screenshot({ path: path.join(output, `semana-${width}.png`), fullPage: true, animations: 'disabled' });
        }
        checks.push('Sete abas sem overflow no desktop e no celular');

        const legacy = structuredClone(source);
        legacy.topics[0].st = 'done'; legacy.sessions.push({ id: 'preservar', sId: 's13', date: '2026-09-01', mins: 90, notes: 'Histórico' });
        const migrated = await open(JSON.stringify(legacy));
        assert.equal(await migrated.evaluate(() => S.topics[0].st), 'done');
        assert.equal(await migrated.evaluate(() => S.sessions[0].mins), 90);
        assert.equal(await migrated.evaluate(() => sub('s13').area), 'interior');
        assert.deepEqual(JSON.parse(await migrated.evaluate(() => localStorage.getItem('teba-rotina-data-antes-dos-semestres'))), legacy);
        const corrupted = await open('{inválido');
        assert.match(await corrupted.locator('#p-hoje').textContent(), /Não foi possível abrir/);
        assert.equal(await corrupted.evaluate(() => localStorage.getItem('teba-rotina-data')), '{inválido');
        checks.push('Migração preserva registros e backup; JSON corrompido não é sobrescrito');
        const blocked = await open(undefined, true);
        assert.equal(await blocked.locator('#save-warning').isVisible(), true);
        assert.match(await blocked.locator('#sync-lbl').textContent(), /não foi possível salvar/);
        assert.equal(await blocked.locator('#export-btn').isEnabled(), true);
        assert.equal(await page.evaluate(() => dateKey(new Date('2026-09-10T01:30:00Z'))), '2026-09-09');
        checks.push('Aviso de falha no armazenamento e datas no fuso local');
        assert.deepEqual(errors, []);
        console.log(JSON.stringify({ checks, errors, output }, null, 2));
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
