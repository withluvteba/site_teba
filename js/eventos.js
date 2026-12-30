// Cliques dos elementos fixos de index.html.
// Os elementos criados dinamicamente são tratados nas funções de renderização.
const pageActions = {
    'exportar-save': function () { oM('export'); },
    'exportar-excel': function () { exportData('xlsx'); },
    'exportar-csv': function () { exportData('csv'); },
    'exportar-json': function () { exportData('json'); },
    'fechar-exportacao': function () { cM('export'); },
    'novo-semestre': function () { oM('semester'); document.getElementById('semester-name').focus(); },
    'editar-semestre': function () { document.getElementById('semester-rename').value = S.name; oM('semester-edit'); },
    'fechar-novo-semestre': function () { cM('semester'); },
    'fechar-editar-semestre': function () { cM('semester-edit'); },
    'fechar-semana': function () { cM('week'); },
    'salvar-semana': function () { saveWeek(); },
    'abrir-menu': function () { oM('amenu'); },
    'fechar-menu': function () { cM('amenu'); },
    'novo-topico': function () { cM('amenu');oM('atopic'); },
    'nova-tarefa': function () { cM('amenu');oM('atask'); },
    'nova-prova': function () { cM('amenu');oM('aexam'); },
    'nova-sessao': function () { cM('amenu');oM('asess'); },
    'nova-materia': function () { cM('amenu');oM('asub'); },
    'nova-materia-dificil': function () { cM('amenu');oM('adifSub'); },
    'nova-dificuldade': function () { cM('amenu');oM('adifEntry'); },
    'fechar-topico': function () { cM('atopic'); },
    'adicionar-topico': function () { addTopic(); },
    'fechar-tarefa': function () { cM('atask'); },
    'adicionar-tarefa': function () { addTask(); },
    'fechar-prova': function () { cM('aexam'); },
    'adicionar-prova': function () { addExam(); },
    'fechar-sessao': function () { cM('asess'); },
    'adicionar-sessao': function () { addSess(); },
    'fechar-materia': function () { cM('asub'); },
    'adicionar-materia': function () { addSub(); },
    'fechar-materia-dificil': function () { cM('adifSub'); },
    'adicionar-materia-dificil': function () { addDifSub(); },
    'fechar-dificuldade': function () { cM('adifEntry'); },
    'adicionar-dificuldade': function () { addDifEntry(); }
};

document.querySelectorAll("[data-action]").forEach(element => {
    // A edição de sessões substitui este handler por saveSessEdit em app.js.
    element.onclick = pageActions[element.dataset.action];
});

document.getElementById('semester-select').addEventListener('change', event => switchSemester(event.target.value));
document.getElementById('semester-form').addEventListener('submit', event => { event.preventDefault(); createSemester(); });
document.getElementById('rename-form').addEventListener('submit', event => { event.preventDefault(); renameSemester(); });
document.addEventListener('keydown', event => {
    if (event.key === 'Escape') document.querySelectorAll('.overlay').forEach(el => el.classList.add('hid'));
});
init();
rProgresso();
