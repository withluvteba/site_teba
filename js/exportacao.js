// Exportações são cópias: não alteram o plano ou o salvamento automático.
function downloadFile(content, name, type) {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const link = document.createElement('a');
    link.href = url; link.download = name;
    document.body.appendChild(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function exportRows() {
    const rows = [];
    for (const semester of DB.semesters) {
        const subjects = [...semester.subjects, ...semester.archivedSubjects];
        const lookup = id => subjects.find(subject => subject.id === id);
        function push(type, subjectId, fields = {}) {
            const subject = lookup(subjectId);
            rows.push({ Tipo: type, Semestre: semester.name, Área: subject ? AREAS[subject.area] : '',
                Matéria: subject?.name || '', Data: '', Descrição: '', Minutos: '', Estado: '', Período: '',
                Dias: '', Emoji: '', Cor: '', Identificador: '', Vínculo: subjectId || '', ...fields });
        }
        push('Semestres', '', { Descrição: semester.name, Identificador: semester.id, Estado: semester.id === DB.activeSemesterId ? 'Selecionado' : '' });
        subjects.forEach(subject => push('Matérias', subject.id, { Identificador: subject.id,
            Estado: semester.subjects.includes(subject) ? 'Ativa' : 'Retirada', Emoji: subject.emoji, Cor: subject.color }));
        [...semester.topics, ...semester.archivedTopics].forEach(topic => push('Tópicos', topic.sId, {
            Identificador: topic.id, Descrição: topic.name, Estado: topic.st, Período: topic.p }));
        [1, 2, 3, 4, 5, 6, 0].forEach(day => {
            const ids = semester.weekly[day] || [];
            if (!ids.length) push('Plano semanal', '', { Dias: DPTS[day] });
            ids.forEach(id => push('Plano semanal', id, { Dias: DPTS[day] }));
        });
        semester.sessions.forEach(session => push('Sessões', session.sId, { Identificador: session.id,
            Data: session.date, Descrição: session.notes, Minutos: session.mins }));
        semester.tasks.forEach(task => push('Tarefas', task.sId, { Identificador: task.id, Data: task.date || '',
            Descrição: task.title, Estado: task.done ? 'Concluída' : 'Pendente' }));
        semester.exams.forEach(exam => push('Provas', exam.subjectId, { Identificador: exam.id, Data: exam.date,
            Descrição: exam.title, Estado: exam.done ? 'Concluída' : 'Pendente' }));
        semester.difSubjects.forEach(subject => push('Matérias dificuldades', '', { Identificador: subject.id,
            Matéria: subject.name, Emoji: subject.emoji, Cor: subject.color }));
        semester.difEntries.forEach(entry => push('Dificuldades', '', { Identificador: entry.id, Data: entry.date,
            Matéria: semester.difSubjects.find(subject => subject.id === entry.subId)?.name || '',
            Vínculo: entry.subId, Descrição: entry.text }));
        Object.entries(semester.notes).forEach(([date, note]) => push('Notas', '', { Data: date, Descrição: note }));
    }
    return rows;
}
function csvCell(value) {
    let text = String(value ?? '');
    // Impede que textos escritos pela usuária sejam interpretados como fórmulas.
    if (/^[\s]*[=+@-]/.test(text)) text = "'" + text;
    return `"${text.replace(/"/g, '""')}"`;
}
function exportData(format) {
    if (!DB) return;
    const filename = `teba-todos-os-semestres-${dateKey()}`;
    if (format === 'json') {
        downloadFile(JSON.stringify(DB, null, 2), `${filename}.json`, 'application/json');
    } else {
        const rows = exportRows();
        const headers = Object.keys(rows[0]);
        if (format === 'csv') {
            const csv = [headers, ...rows.map(row => headers.map(key => row[key]))].map(row => row.map(csvCell).join(';')).join('\r\n');
            downloadFile('\uFEFF' + csv, `${filename}.csv`, 'text/csv;charset=utf-8');
        } else if (format === 'xlsx') {
            if (typeof XLSX === 'undefined') { alert('Não foi possível carregar a exportação Excel. Você ainda pode exportar em CSV ou JSON.'); return; }
            const workbook = XLSX.utils.book_new();
            [...new Set(rows.map(row => row.Tipo))].forEach(type => {
                const sheet = XLSX.utils.json_to_sheet(rows.filter(row => row.Tipo === type), { header: headers });
                sheet['!cols'] = headers.map(key => ({ wch: ['Descrição', 'Matéria'].includes(key) ? 52 : key === 'Minutos' ? 12 : 24 }));
                sheet['!autofilter'] = { ref: sheet['!ref'] };
                XLSX.utils.book_append_sheet(workbook, sheet, type);
            });
            downloadFile(XLSX.write(workbook, { type: 'array', bookType: 'xlsx', compression: true }), `${filename}.xlsx`, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        }
    }
    cM('export');
}
