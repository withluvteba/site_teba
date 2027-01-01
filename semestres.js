// Gestão de semestres, matérias e distribuição semanal.
function renderSemesterPicker() {
    const select = document.getElementById('semester-select');
    select.innerHTML = DB.semesters.map(s => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('');
    select.value = S.id;
}
function refreshPages() {
    rHoje(); rSemana(); rMes(); rMaterias(); rDificuldades(); rAgenda(); rProgresso();
}
function switchSemester(id) {
    const next = DB.semesters.find(s => s.id === id);
    if (!next) return;
    S = next;
    DB.activeSemesterId = id;
    window._mf = 'all'; window._po = { dia: 0, semana: 0, mes: 0 };
    document.querySelectorAll('.overlay').forEach(el => el.classList.add('hid'));
    resetSessionForm();
    save(); renderSemesterPicker(); refreshPages();
}
function createSemester() {
    const input = document.getElementById('semester-name');
    const name = input.value.trim();
    if (!name) { input.focus(); return; }
    if (DB.semesters.some(s => s.name.toLocaleLowerCase() === name.toLocaleLowerCase())) {
        alert('Já existe um semestre com esse nome. Escolha outro nome.'); return;
    }
    const semester = emptySemester(name, uid());
    if (document.getElementById('semester-copy').checked) {
        semester.subjects = clone(S.subjects);
        semester.weekly = clone(S.weekly);
    }
    DB.semesters.push(semester);
    switchSemester(semester.id);
    input.value = '';
    document.querySelector('[data-t="progresso"]').click();
}
function renameSemester() {
    const input = document.getElementById('semester-rename');
    const name = input.value.trim();
    if (!name) { input.focus(); return; }
    if (DB.semesters.some(s => s.id !== S.id && s.name.toLocaleLowerCase() === name.toLocaleLowerCase())) {
        alert('Já existe um semestre com esse nome.'); return;
    }
    S.name = name; save(); renderSemesterPicker(); cM('semester-edit'); refreshPages();
}
function subjectFields(subject = null) {
    const days = [1, 2, 3, 4, 5, 6, 0];
    document.getElementById('sb-days').innerHTML = days.map(day => `<label class="day-choice"><input type="checkbox" value="${day}" ${subject && (S.weekly[day] || []).includes(subject.id) ? 'checked' : ''}>${DPTS[day]}</label>`).join('');
}
function editSubject(id) {
    const subject = S.subjects.find(s => s.id === id);
    if (!subject) return;
    oM('asub');
    document.getElementById('sb-id').value = id;
    document.getElementById('sb-n').value = subject.name;
    document.getElementById('sb-e').value = subject.emoji;
    document.getElementById('sb-area').value = subject.area;
    document.getElementById('subject-heading').textContent = 'EDITAR MATÉRIA';
    document.querySelector('[data-action="adicionar-materia"]').textContent = 'SALVAR MATÉRIA';
    S.sc = subject.color; drawSw(); subjectFields(subject);
}
function addSub() {
    const name = document.getElementById('sb-n').value.trim();
    if (!name) { document.getElementById('sb-n').focus(); return; }
    const id = document.getElementById('sb-id').value || uid();
    const subject = S.subjects.find(s => s.id === id);
    const values = { id, name, emoji: document.getElementById('sb-e').value.trim() || '📖',
        color: S.sc || COLS[0], area: document.getElementById('sb-area').value };
    if (subject) Object.assign(subject, values); else S.subjects.push(values);
    const selected = [...document.querySelectorAll('#sb-days input:checked')].map(el => Number(el.value));
    for (let day = 0; day < 7; day++) {
        const list = S.weekly[day] || [];
        S.weekly[day] = selected.includes(day) ? (list.includes(id) ? list : [...list, id]) : list.filter(value => value !== id);
    }
    save(); cM('asub'); refreshPages();
}
function delSub(id) {
    const subject = S.subjects.find(s => s.id === id);
    if (!subject || !confirm(`Retirar ${subject.name} deste semestre? O histórico será preservado e você poderá restaurar a matéria.`)) return;
    S.archivedSubjects.push(subject);
    S.subjects = S.subjects.filter(s => s.id !== id);
    S.archivedTopics.push(...S.topics.filter(t => t.sId === id));
    S.topics = S.topics.filter(t => t.sId !== id);
    Object.keys(S.weekly).forEach(day => { S.weekly[day] = S.weekly[day].filter(value => value !== id); });
    save(); refreshPages();
}
function restoreSubject(id) {
    const subject = S.archivedSubjects.find(s => s.id === id);
    if (!subject) return;
    S.subjects.push(subject);
    S.archivedSubjects = S.archivedSubjects.filter(s => s.id !== id);
    S.topics.push(...S.archivedTopics.filter(t => t.sId === id));
    S.archivedTopics = S.archivedTopics.filter(t => t.sId !== id);
    save(); refreshPages(); editSubject(id);
}
function editWeek(day) {
    document.getElementById('week-day').value = day;
    document.getElementById('week-heading').textContent = DPTS[day];
    document.getElementById('week-subjects').innerHTML = S.subjects.length ? S.subjects.map(subject => `<label class="week-choice"><input type="checkbox" value="${esc(subject.id)}" ${(S.weekly[day] || []).includes(subject.id) ? 'checked' : ''}><span>${esc(subject.emoji)} ${esc(subject.name)}<small>${AREAS[subject.area]}</small></span></label>`).join('') : '<p>Adicione matérias na aba Matérias para montar sua semana.</p>';
    oM('week');
}
function saveWeek() {
    const day = document.getElementById('week-day').value;
    const checked = [...document.querySelectorAll('#week-subjects input:checked')].map(el => el.value);
    const existing = S.weekly[day] || [];
    S.weekly[day] = [...existing.filter(id => checked.includes(id)), ...checked.filter(id => !existing.includes(id))];
    save(); cM('week'); rSemana(); rHoje();
}
function resetSessionForm() {
    window._editSessId = null;
    const button = document.querySelector('#m-asess .btn-pk');
    button.textContent = '＋ REGISTRAR'; button.onclick = addSess;
    document.getElementById('ss-m').value = '';
    document.getElementById('ss-o').value = '';
    document.getElementById('ss-d').value = tStr();
}
