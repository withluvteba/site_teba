// Inject bear SVG into header/footer
function bearSvg(size) { return `<svg width="${size}" height="${size}" viewBox="0 0 16 16"><use href="#bear"/></svg>` }
function moonSvg(size) { return `<svg width="${size}" height="${size}" viewBox="0 0 16 16"><use href="#moon"/></svg>` }
document.getElementById('bear-header').innerHTML = bearSvg(56);
document.getElementById('bear-footer').innerHTML = bearSvg(48);


function setSyncLbl(txt, ok) {
    const dot = document.getElementById('sync-dot');
    const lbl = document.getElementById('sync-lbl');
    if (dot) dot.className = 'sync-dot' + (ok ? '' : ' saving');
    if (lbl) lbl.textContent = txt;
}
function uid() { return 'i' + Date.now() + Math.random().toString(36).slice(2, 5); }
function now() { return new Date(); }
function tStr() { return dateKey(now()); }
function dow() { return now().getDay(); }
function sub(id) { return [...S.subjects, ...S.archivedSubjects].find(s => s.id === id) || {}; }
function ddiff(ds) { const n = new Date(); n.setHours(0, 0, 0, 0); return Math.ceil((new Date(ds + 'T00:00:00') - n) / 86400000); }
function fdate(ds) { if (!ds) return ''; const [y, m, d] = ds.split('-'); return `${d}/${m}`; }
function tSubs() { return (S.weekly[dow()] || []).map(id => sub(id)).filter(s => s.id); }
function wDays() {
    const d = now(), dw2 = d.getDay(); d.setHours(0, 0, 0, 0);
    const mon = new Date(d); mon.setDate(d.getDate() - ((dw2 + 6) % 7));
    return Array.from({ length: 7 }, (_, i) => { const x = new Date(mon); x.setDate(mon.getDate() + i); if (i === 6) x.setHours(23, 59, 59, 999); return x; });
}
function ovCount() { return S.topics.filter(t => t.st === 'overdue').length; }

function TR(t, src) {
    const done = t.st === 'done', late = t.st === 'overdue';
    return `<div class="tr"><div class="chk${done ? ' on' : ''}" onclick="togT('${t.id}','${src}')">${done ? '✓' : ''}</div><span class="tn${done ? ' done' : ''}">${esc(t.name)}</span>${late ? '<span class="bdg">ATRASADO</span>' : ''}</div>`;
}

function rHoje() {
    const el = document.getElementById('p-hoje'), n = now();
    const day = n.getDate(), mo = n.toLocaleDateString('pt-BR', { month: 'long' }), wd = n.toLocaleDateString('pt-BR', { weekday: 'long' });
    const ts = tSubs();
    const mins = S.sessions.filter(s => s.date === tStr()).reduce((a, s) => a + (s.mins || 0), 0);
    const ov = ovCount();
    const upEx = S.exams.filter(e => !e.done && ddiff(e.date) >= 0 && ddiff(e.date) <= 7).sort((a, b) => a.date.localeCompare(b.date));
    const ptasks = S.tasks.filter(t => !t.done && (t.date === tStr() || !t.date));
    let h = '';

    // Today hero with bear
    h += `<div class="card card-pink"><div class="today">
    <div class="bear-md">${bearSvg(72)}</div>
    <div class="info">
      <div class="day">${String(day).padStart(2, '0')}/${String(n.getMonth() + 1).padStart(2, '0')}</div>
      <div class="wd">${wd}, ${mo}</div>
      ${mins > 0 ? `<div class="mins">⏱ ${mins} MIN HOJE</div>` : ''}
    </div>
  </div></div>`;

    if (ov > 0) h += `<div class="aw"><span style="font-size:18px">⚠</span><div class="at"><strong>${ov} tópico${ov > 1 ? 's' : ''} atrasado${ov > 1 ? 's' : ''}</strong> — veja a aba Mês para organizar ♡</div></div>`;

    if (ts.length === 0) {
        h += `<div class="card card-lilac">
      <div class="rest">
<div class="moon">${moonSvg(64)}</div>
<h3>DIA LIVRE ♡</h3>
<p>descanso merecido!<br/>você não precisa ser perfeita ★<br/>só consistente ✿</p>
      </div>
    </div>`;
    } else {
        h += `<div class="card"><div class="card-title">Matérias de hoje</div>`;
        if (ts.length === 0) h += `<div class="empty">Nenhuma matéria configurada para hoje.</div>`;
        else ts.forEach(s => {
            const pts = S.topics.filter(t => t.sId === s.id && t.st !== 'done').slice(0, 3);
            h += `<div class="sg"><div class="sgl"><span class="sdot" style="background:${s.color}"></span><span class="sn">${esc(s.emoji)} ${esc(s.name)}</span></div>`;
            if (pts.length === 0) h += `<div style="font-size:13px;color:var(--ink-soft);padding-left:14px">✓ todos concluídos!</div>`;
            else pts.forEach(t => { h += TR(t, 'hoje'); });
            h += `</div>`;
        });
        h += `</div>`;
    }

    if (ptasks.length > 0) {
        h += `<div class="card card-cream"><div class="card-title">Tarefas pendentes</div>`;
        ptasks.forEach(t => {
            const sb = t.sId ? sub(t.sId) : null;
            h += `<div class="tr"><div class="chk" onclick="togTask('${t.id}')"></div><span class="tn">${esc(t.title)}${sb ? ` <span style="font-size:13px">${esc(sb.emoji)}</span>` : ''}</span><button class="bg" onclick="delTask('${t.id}')">×</button></div>`;
        });
        h += `</div>`;
    }
    if (upEx.length > 0) {
        h += `<div class="card card-pink"><div class="card-title">Provas — próximos 7 dias</div>`;
        upEx.forEach(e => {
            const sb = sub(e.subjectId), df = ddiff(e.date);
            h += `<div class="er"><div class="dbdg">${fdate(e.date)}<br><span style="font-size:6px">${df === 0 ? 'HOJE' : df === 1 ? 'AMANHÃ' : df + 'D'}</span></div><div style="flex:1"><div style="font-size:14px;font-weight:600">${esc(e.title)}</div>${sb.name ? `<div style="font-size:12px;color:var(--ink-soft)">${esc(sb.emoji)} ${esc(sb.name)}</div>` : ''}</div></div>`;
        });
        h += `</div>`;
    }

    const note = S.notes[tStr()] || '';
    h += `<div class="card card-cream"><div class="card-title">Nota do dia</div><textarea class="nta" id="dn" placeholder="o que você estudou? planos pra amanhã..." oninput="saveNote()">${esc(note)}</textarea></div>`;
    h += `<div class="qte">você não precisa ser perfeita — só consistente ✿</div>`;

    el.innerHTML = h;
}

function rSemana() {
    const el = document.getElementById('p-semana'), n = now();
    n.setHours(0, 0, 0, 0);
    const done = S.topics.filter(t => t.st === 'done').length, tot = S.topics.length, pct = tot > 0 ? Math.round(done / tot * 100) : 0;
    const wMin = S.sessions.filter(s => { const d = new Date(s.date + 'T00:00:00'), wd = wDays(); return d >= wd[0] && d <= wd[6]; }).reduce((a, s) => a + (s.mins || 0), 0);
    let h = '';

    h += `<div class="card card-lilac" style="display:flex;gap:12px;align-items:center">
    <div style="flex:none">${bearSvg(60)}</div>
    <div style="flex:1">
      <div class="card-title" style="margin-bottom:4px">Sua semana ♡</div>
      <div style="font-size:13px;color:var(--ink-soft)">${wMin > 0 ? `⏱ ${wMin} min estudados` : 'Vamos começar com calma!'}</div>
    </div>
  </div>`;

    h += `<div class="stats">
    <div class="stat"><div class="stat-n">${done}</div><div class="stat-l">FEITOS</div></div>
    <div class="stat"><div class="stat-n">${tot - done}</div><div class="stat-l">PENDENTES</div></div>
    <div class="stat"><div class="stat-n">${pct}%</div><div class="stat-l">PROGRESSO</div></div>
  </div>`;

    h += `<div class="card"><div class="card-title">Progresso do mês</div><div class="pw"><div class="pb" style="width:${pct}%"></div></div><div class="plbl">${done} de ${tot} tópicos</div></div>`;

    wDays().forEach(day => {
        const dw2 = day.getDay(); day.setHours(0, 0, 0, 0);
        const isT = day.getTime() === n.getTime();
        const subs2 = (S.weekly[dw2] || []).map(id => sub(id)).filter(s => s.id);
        h += `<div class="wd ${isT ? 'today-wd' : ''}"><div class="wh"><div class="wn">${isT ? '★ ' : ''}${DPTS[dw2]}${isT ? ' (HOJE)' : ''}</div><div class="week-heading-actions"><div class="wdt">${day.getDate()}/${day.getMonth() + 1}</div><button class="btn btn-sm" onclick="editWeek(${dw2})" aria-label="Editar ${DPTS[dw2]}">EDITAR</button></div></div>`;
        if (subs2.length === 0) h += `<div style="padding:10px 12px;font-size:13px;color:var(--ink-soft)">sem matérias definidas</div>`;
        else { h += `<div class="wch">`; subs2.forEach(s => { h += `<span class="chip" style="background:${s.color}">${esc(s.emoji)} ${esc(s.name)}</span>`; }); h += `</div>`; }
        h += `</div>`;
    });
    el.innerHTML = h;
}

function rMes() {
    const el = document.getElementById('p-mes'), fil = window._mf || 'all';
    const done = S.topics.filter(t => t.st === 'done').length, tot = S.topics.length, pct = tot > 0 ? Math.round(done / tot * 100) : 0;
    const lN = S.topics.filter(t => t.st === 'overdue').length;
    let h = '';

    h += `<div class="card card-pink" style="display:flex;gap:12px;align-items:center">
    <div style="flex:none">${bearSvg(60)}</div>
    <div style="flex:1">
      <div class="card-title" style="margin-bottom:6px">Progresso do mês</div>
      <div class="pw"><div class="pb" style="width:${pct}%"></div></div>
      <div class="plbl">${done}/${tot} tópicos · ${pct}%</div>
    </div>
  </div>`;

    h += `<div class="pills">
    <button class="pill${fil === 'all' ? ' on' : ''}" onclick="setMF('all')">TODOS</button>
    <button class="pill${fil === 'pending' ? ' on' : ''}" onclick="setMF('pending')">PENDENTES</button>
    <button class="pill${fil === 'overdue' ? ' on' : ''}" onclick="setMF('overdue')">⚠ ATRASADOS${lN > 0 ? ` (${lN})` : ''}</button>
    <button class="pill${fil === 'done' ? ' on' : ''}" onclick="setMF('done')">✓ FEITOS</button>
  </div>`;

    S.subjects.forEach(s => {
        let pts = S.topics.filter(t => t.sId === s.id);
        const all = [...pts];
        if (fil !== 'all') pts = pts.filter(t => t.st === fil);
        if (pts.length === 0 && fil !== 'all') return;
        if (all.length === 0) return;
        const dn = all.filter(t => t.st === 'done').length, pc = Math.round(dn / all.length * 100);
        h += `<div class="ss" id="ss-${s.id}">
      <div class="sh" onclick="togSec('ss-${s.id}')">
<div class="sdot" style="background:${s.color}"></div>
<span class="sn">${esc(s.emoji)} ${esc(s.name)}</span>
<span class="sc">${dn}/${all.length}</span>
<span class="chev">▾</span>
      </div>
      <div class="ss-prog"><div class="pw"><div class="pb" style="width:${pc}%"></div></div></div>
      <div class="sb">`;
        if (pts.length === 0) h += `<div style="font-size:13px;color:var(--ink-soft);padding:4px 0">${fil === 'done' ? 'Nenhum tópico concluído ainda.' : 'Nenhum tópico nesta categoria.'}</div>`;
        else pts.forEach(t => { h += TR(t, 'mes'); });
        h += `</div></div>`;
    });
    el.innerHTML = h;
}

function rMaterias() {
    const el = document.getElementById('p-materias');
    let h = `<div class="card card-lilac" style="display:flex;gap:12px;align-items:center">
    <div style="flex:none">${bearSvg(56)}</div>
    <div style="flex:1">
      <div class="row-between" style="margin:0">
<span class="label">Suas matérias ♡</span>
<button class="btn btn-pk btn-sm" onclick="oM('asub')">＋ NOVA</button>
      </div>
    </div>
  </div>`;
    h += '<p class="section-hint">Abra uma matéria para ver os tópicos, editar seus dias e área ou retirá-la deste semestre.</p>';
    S.subjects.forEach(s => {
        const pts = S.topics.filter(t => t.sId === s.id);
        const dn = pts.filter(t => t.st === 'done').length, pc = pts.length > 0 ? Math.round(dn / pts.length * 100) : 0;
        h += `<div class="ss" id="ms-${s.id}">
      <div class="sh" onclick="togSec('ms-${s.id}')">
<div class="sdot" style="background:${s.color}"></div>
<span class="sn">${esc(s.emoji)} ${esc(s.name)}</span>
<span class="subject-area">${AREAS[s.area]}</span><span class="sc">${pts.length} TÓP.</span>
<span class="chev">▾</span>
      </div>
      <div class="ss-prog"><div class="pw"><div class="pb" style="width:${pc}%"></div></div></div>
      <div class="sb">
<div style="display:flex;gap:6px;margin-bottom:9px">
  <button class="btn btn-sm" onclick="oTopicFor('${s.id}')">＋ TÓPICO</button>
  <button class="btn btn-sm" onclick="editSubject('${s.id}')">EDITAR</button>
  <button class="btn btn-sm" onclick="delSub('${s.id}')">RETIRAR</button>
</div>`;
        if (pts.length === 0) h += `<div style="font-size:13px;color:var(--ink-soft)">nenhum tópico ainda. adicione! ✿</div>`;
        else pts.forEach(t => { h += `<div class="tr"><div class="chk${t.st === 'done' ? ' on' : ''}" onclick="togT('${t.id}','materias')">${t.st === 'done' ? '✓' : ''}</div><span class="tn${t.st === 'done' ? ' done' : ''}">${esc(t.name)}</span><button class="bg" onclick="delTopic('${t.id}')">×</button></div>`; });
        h += `</div></div>`;
    });
    if (!S.subjects.length) h += `<div class="card empty-state"><h3>Um semestre cheio de possibilidades ♡</h3><p>Adicione sua primeira matéria, escolha a área e os dias de estudo.</p><button class="btn btn-pk" onclick="oM('asub')">＋ ADICIONAR MATÉRIA</button></div>`;
    if (S.archivedSubjects.length) h += '<details class="card"><summary>Matérias retiradas · ' + S.archivedSubjects.length + '</summary>' + S.archivedSubjects.map(subject => `<div class="archived-row"><span>${esc(subject.name)}</span><button class="btn btn-sm" onclick="restoreSubject('${subject.id}')">RESTAURAR</button></div>`).join('') + '</details>';
    el.innerHTML = h;
}

function rDificuldades() {
    const el = document.getElementById('p-dificuldades');
    let h = `<div class="card card-lilac" style="display:flex;gap:12px;align-items:center">
    <div style="flex:none">${bearSvg(56)}</div>
    <div style="flex:1">
      <div class="row-between" style="margin:0">
<span class="label">Dificuldades ♡</span>
<button class="btn btn-pk btn-sm" onclick="oM('adifSub')">＋ NOVA MATÉRIA</button>
      </div>
    </div>
  </div>`;
    if (!S.difSubjects || S.difSubjects.length === 0) {
        h += `<div class="card"><div class="empty">nenhuma matéria ainda. adicione uma! ✿</div></div>`;
    } else {
        S.difSubjects.forEach(s => {
            const entries = (S.difEntries || []).filter(e => e.subId === s.id);
            h += `<div class="ss" id="dss-${s.id}">
      <div class="sh" onclick="togSec('dss-${s.id}')">
<div class="sdot" style="background:${s.color}"></div>
<span class="sn">${esc(s.emoji)} ${esc(s.name)}</span>
<span class="sc">${entries.length} ENTR.</span>
<span class="chev">▾</span>
      </div>
      <div class="sb">
<div style="display:flex;gap:6px;margin-bottom:9px">
  <button class="btn btn-sm" onclick="oDifEntryFor('${s.id}')">＋ REGISTRAR</button>
  <button class="btn btn-sm" style="color:#a32d2d" onclick="delDifSub('${s.id}')">EXCLUIR</button>
</div>`;
            if (entries.length === 0) h += `<div style="font-size:13px;color:var(--ink-soft)">nenhuma dificuldade registrada ainda. ✿</div>`;
            else entries.forEach(e => {
                h += `<div class="tr"><span style="font-size:11px;color:var(--ink-soft);font-family:'Press Start 2P',monospace;min-width:34px">${fdate(e.date)}</span><span class="tn" style="flex:1">${esc(e.text)}</span><button class="bg" onclick="delDifEntry('${e.id}')">×</button></div>`;
            });
            h += `</div></div>`;
        });
    }
    el.innerHTML = h;
}

function rAgenda() {
    const el = document.getElementById('p-agenda');
    const exams = S.exams.filter(e => !e.done).sort((a, b) => a.date.localeCompare(b.date));
    const tasks = S.tasks.filter(t => !t.done).sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'));
    let h = `<div class="card card-cream" style="display:flex;gap:12px;align-items:center">
    <div style="flex:none">${bearSvg(56)}</div>
    <div style="flex:1">
      <div class="card-title" style="margin-bottom:8px">Sua agenda ✿</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
<button class="btn btn-pk btn-sm" onclick="oM('aexam')">＋ PROVA</button>
<button class="btn btn-sm" onclick="oM('atask')">＋ TAREFA</button>
<button class="btn btn-sm" onclick="oM('asess')">＋ SESSÃO</button>
      </div>
    </div>
  </div>`;
    h += `<div class="card card-pink"><div class="card-title">Provas agendadas</div>`;
    if (exams.length === 0) h += `<div class="empty">nenhuma prova agendada! ♡</div>`;
    else exams.forEach(e => {
        const sb = sub(e.subjectId), df = ddiff(e.date);
        const lbl = df < 0 ? `${Math.abs(df)}D ATRÁS` : df === 0 ? 'HOJE' : df === 1 ? 'AMANHÃ' : `EM ${df}D`;
        h += `<div class="er"><div class="dbdg">${fdate(e.date)}<br><span style="font-size:6px">${lbl}</span></div><div style="flex:1"><div style="font-size:14px;font-weight:600">${esc(e.title)}</div>${sb.name ? `<div style="font-size:12px;color:var(--ink-soft)">${esc(sb.emoji)} ${esc(sb.name)}</div>` : ''}</div><button class="bg" onclick="togExam('${e.id}')">✓</button><button class="bg" onclick="delExam('${e.id}')">×</button></div>`;
    });
    h += `</div><div class="card"><div class="card-title">Tarefas</div>`;
    if (tasks.length === 0) h += `<div class="empty">nenhuma tarefa pendente! ✿</div>`;
    else tasks.forEach(t => {
        const sb = t.sId ? sub(t.sId) : null;
        h += `<div class="tr"><div class="chk" onclick="togTask('${t.id}')"></div><span class="tn">${esc(t.title)}${t.date ? ` <span style="font-size:12px;color:var(--ink-soft)">${fdate(t.date)}</span>` : ''}</span>${sb ? `<span style="font-size:14px">${esc(sb.emoji)}</span>` : ''}<button class="bg" onclick="delTask('${t.id}')">×</button></div>`;
    });
    h += `</div>`;
    const allSess = [...S.sessions].reverse();
    h += `<div class="card card-lilac"><div class="card-title">Sessões de estudo (${allSess.length})</div>`;
    if (allSess.length === 0) h += `<div class="empty">nenhuma sessão registrada ainda.</div>`;
    else allSess.forEach(s => {
        const sb = sub(s.sId);
        h += `<div class="tr"><span style="font-size:18px">${esc(sb.emoji || '📖')}</span><div style="flex:1"><div style="font-size:14px;font-weight:600">${esc(sb.name || '?')} — ${s.mins} min</div>${s.notes ? `<div style="font-size:12px;color:var(--ink-soft)">${esc(s.notes)}</div>` : ''}<div style="font-size:11px;color:var(--ink-soft);font-family:'Press Start 2P',monospace">${fdate(s.date)}</div></div><button class="bg" onclick="editSess('${s.id}')" title="Editar">✎</button><button class="bg" onclick="delSess('${s.id}')" title="Excluir">×</button></div>`;
    });
    h += `</div>`;
    el.innerHTML = h;
}

// Actions
function togT(id, src) {
    const t = S.topics.find(t => t.id === id); if (!t) return;
    t.st = t.st === 'done' ? 'pending' : 'done'; save();
    if (src === 'hoje') rHoje(); else if (src === 'mes') rMes(); else if (src === 'materias') rMaterias();
    if (document.getElementById('p-semana').classList.contains('on')) rSemana();
}
function togTask(id) { const t = S.tasks.find(t => t.id === id); if (!t) return; t.done = !t.done; save(); rHoje(); if (document.getElementById('p-agenda').classList.contains('on')) rAgenda(); }
function delTask(id) { S.tasks = S.tasks.filter(t => t.id !== id); save(); rHoje(); if (document.getElementById('p-agenda').classList.contains('on')) rAgenda(); }
function togExam(id) { const e = S.exams.find(e => e.id === id); if (!e) return; e.done = !e.done; save(); rAgenda(); rHoje(); }
function delExam(id) { S.exams = S.exams.filter(e => e.id !== id); save(); rAgenda(); rHoje(); }
function delTopic(id) { S.topics = S.topics.filter(t => t.id !== id); save(); rMaterias(); rMes(); }
function delSess(id) { if (!confirm('Excluir esta sessão?')) return; S.sessions = S.sessions.filter(s => s.id !== id); save(); rAgenda(); rHoje(); }
function editSess(id) {
    const s = S.sessions.find(s => s.id === id); if (!s) return;
    oM('asess');
    {
        popSubs();
        const ss = document.getElementById('ss-s'), sm = document.getElementById('ss-m'), so = document.getElementById('ss-o');
        if (ss && !S.subjects.some(subject => subject.id === s.sId)) {
            const subject = sub(s.sId);
            ss.add(new Option(subject.name || 'Matéria retirada', s.sId));
        }
        document.getElementById('ss-d').value = s.date;
        if (ss) ss.value = s.sId; if (sm) sm.value = s.mins; if (so) so.value = s.notes || '';
        window._editSessId = id;
        const btn = document.querySelector('#m-asess .btn-pk');
        if (btn) { btn.textContent = 'SALVAR'; btn.onclick = saveSessEdit; }
    }
}
function saveSessEdit() {
    const id = window._editSessId; if (!id) return;
    const s = S.sessions.find(s => s.id === id); if (!s) return;
    const sId = document.getElementById('ss-s')?.value, mins = Number(document.getElementById('ss-m')?.value), notes = document.getElementById('ss-o')?.value.trim();
    if (!sId || !Number.isInteger(mins) || mins <= 0) { alert('Escolha a matéria e uma duração positiva em minutos.'); return; }
    s.sId = sId; s.mins = mins; s.notes = notes; s.date = document.getElementById('ss-d').value || tStr(); save();
    window._editSessId = null;
    const btn = document.querySelector('#m-asess .btn-pk');
    if (btn) { btn.textContent = '＋ REGISTRAR'; btn.onclick = addSess; }
    cM('asess'); rAgenda(); rHoje();
}

function saveNote() { const v = document.getElementById('dn')?.value || ''; S.notes[tStr()] = v; save(); }
function setMF(f) { window._mf = f; rMes(); }
function togSec(id) { document.getElementById(id)?.classList.toggle('op'); }
function oTopicFor(sId) { oM('atopic'); document.getElementById('tp-s').value = sId; }

// Modals
function oM(name) {
    document.getElementById(`m-${name}`).classList.remove('hid');
    if (['atopic', 'atask', 'aexam', 'asess'].includes(name)) popSubs();
    if (name === 'asess') resetSessionForm();
    if (name === 'asub') {
        document.getElementById('sb-id').value = '';
        document.getElementById('sb-n').value = '';
        document.getElementById('sb-e').value = '';
        document.getElementById('sb-area').value = 'mediciner';
        document.getElementById('subject-heading').textContent = 'NOVA MATÉRIA';
        document.querySelector('[data-action="adicionar-materia"]').textContent = '＋ CRIAR MATÉRIA';
        subjectFields(); drawSw();
    }
    if (name === 'adifSub') drawDifSw();
    if (name === 'adifEntry') popDifSubs();
}
function cM(name) { document.getElementById(`m-${name}`).classList.add('hid'); }
function popSubs() {
    const opts = S.subjects.map(s => `<option value="${s.id}">${esc(s.emoji)} ${esc(s.name)}</option>`).join('');
    const optsc = `<option value="">— Sem matéria —</option>` + opts;
    ['tp-s', 'ex-s', 'ss-s'].forEach(id => { const el = document.getElementById(id); if (el) el.innerHTML = opts; });
    const tk = document.getElementById('tk-s'); if (tk) tk.innerHTML = optsc;
}
function drawSw() {
    const el = document.getElementById('col-sw'); if (!el) return;
    el.innerHTML = COLS.map(c => `<div class="sw${S.sc === c ? ' on' : ''}" style="background:${c}" onclick="selC('${c}')"></div>`).join('');
}
function selC(c) { S.sc = c; drawSw(); drawDifSw(); }

function addTopic() {
    const sId = document.getElementById('tp-s')?.value, name = document.getElementById('tp-n')?.value.trim(), p = document.getElementById('tp-p')?.value || 'month';
    if (!name || !sId) { alert('Preencha todos os campos!'); return; }
    S.topics.push({ id: uid(), sId, name, st: 'pending', p }); save();
    document.getElementById('tp-n').value = ''; cM('atopic'); rMes(); rMaterias(); rHoje();
}
function addTask() {
    const title = document.getElementById('tk-n')?.value.trim(), date = document.getElementById('tk-d')?.value || null, sId = document.getElementById('tk-s')?.value || null;
    if (!title) { alert('Descreva a tarefa!'); return; }
    S.tasks.push({ id: uid(), title, date, sId, done: false }); save();
    document.getElementById('tk-n').value = ''; document.getElementById('tk-d').value = '';
    cM('atask'); rHoje(); if (document.getElementById('p-agenda').classList.contains('on')) rAgenda();
}
function addExam() {
    const title = document.getElementById('ex-n')?.value.trim(), subjectId = document.getElementById('ex-s')?.value, date = document.getElementById('ex-d')?.value;
    if (!title || !date || !subjectId) { alert('Preencha nome, matéria e data!'); return; }
    S.exams.push({ id: uid(), title, subjectId, date, done: false }); save();
    document.getElementById('ex-n').value = ''; document.getElementById('ex-d').value = '';
    cM('aexam'); rHoje(); if (document.getElementById('p-agenda').classList.contains('on')) rAgenda();
}
function addSess() {
    const sId = document.getElementById('ss-s')?.value, mins = Number(document.getElementById('ss-m')?.value), notes = document.getElementById('ss-o')?.value.trim();
    const dateVal = document.getElementById('ss-d')?.value || tStr();
    if (!sId || !Number.isInteger(mins) || mins <= 0) { alert('Escolha a matéria e uma duração positiva em minutos.'); return; }
    S.sessions.push({ id: uid(), sId, mins, notes, date: dateVal }); save();
    document.getElementById('ss-m').value = ''; document.getElementById('ss-o').value = '';
    document.getElementById('ss-d').value = tStr();
    cM('asess'); rHoje(); if (document.getElementById('p-agenda').classList.contains('on')) rAgenda();
}
function addDifSub() {
    const name = document.getElementById('ds-n')?.value.trim(), emoji = document.getElementById('ds-e')?.value.trim() || '📌';
    if (!name) { alert('Digite o nome da matéria!'); return; }
    if (!S.difSubjects) S.difSubjects = [];
    S.difSubjects.push({ id: uid(), name, emoji, color: S.sc || COLS[0] }); save();
    document.getElementById('ds-n').value = ''; document.getElementById('ds-e').value = '';
    cM('adifSub'); rDificuldades();
}
function addDifEntry() {
    const subId = document.getElementById('de-s')?.value, text = document.getElementById('de-t')?.value.trim();
    if (!subId || !text) { alert('Preencha todos os campos!'); return; }
    if (!S.difEntries) S.difEntries = [];
    S.difEntries.push({ id: uid(), subId, text, date: tStr() }); save();
    document.getElementById('de-t').value = '';
    cM('adifEntry'); rDificuldades();
}
function delDifSub(id) {
    if (!confirm('Excluir esta matéria e todas suas entradas?')) return;
    S.difSubjects = (S.difSubjects || []).filter(s => s.id !== id);
    S.difEntries = (S.difEntries || []).filter(e => e.subId !== id);
    save(); rDificuldades();
}
function delDifEntry(id) {
    S.difEntries = (S.difEntries || []).filter(e => e.id !== id);
    save(); rDificuldades();
}
function oDifEntryFor(subId) {
    oM('adifEntry');
    document.getElementById('de-s').value = subId;
}
function popDifSubs() {
    const opts = (S.difSubjects || []).map(s => `<option value="${s.id}">${esc(s.emoji)} ${esc(s.name)}</option>`).join('');
    const el = document.getElementById('de-s'); if (el) el.innerHTML = opts;
}
function drawDifSw() {
    const el = document.getElementById('dif-col-sw'); if (!el) return;
    el.innerHTML = COLS.map(c => `<div class="sw${S.sc === c ? ' on' : ''}" style="background:${c}" onclick="selC('${c}')"></div>`).join('');
}
document.querySelectorAll('.overlay').forEach(o => { o.addEventListener('click', e => { if (e.target === o) o.classList.add('hid'); }); });
document.querySelectorAll('.tab').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.tab').forEach(b => b.classList.remove('on'));
        document.querySelectorAll('.pane').forEach(p => p.classList.remove('on'));
        btn.classList.add('on');
        const t = btn.dataset.t;
        document.getElementById(`p-${t}`).classList.add('on');
        if (t === 'hoje') rHoje(); else if (t === 'semana') rSemana(); else if (t === 'mes') rMes(); else if (t === 'materias') rMaterias(); else if (t === 'dificuldades') rDificuldades(); else if (t === 'agenda') rAgenda(); else if (t === 'progresso') rProgresso();
    });
});
