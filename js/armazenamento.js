// O documento inteiro é JSON; S aponta para o semestre selecionado em DB.
const STORAGE_KEY = 'teba-rotina-data';
const BACKUP_KEY = 'teba-rotina-data-antes-dos-semestres';
const AREAS = { mediciner: 'mediciner', interior: 'interior designer' };
let DB;
let S;
let storageAvailable = true;

function clone(value) { return JSON.parse(JSON.stringify(value)); }
function esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function dateKey(date = new Date()) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
function defaultArea(subject) {
    return /academia|representa|projetual|criativo|estética|visuais|artes/i.test(subject.name) ? 'interior' : 'mediciner';
}
function emptySemester(name, id) {
    return { id, name, subjects: [], archivedSubjects: [], topics: [], archivedTopics: [], weekly: {},
        tasks: [], exams: [], sessions: [], notes: {}, sc: COLS[0], difSubjects: [], difEntries: [] };
}
function normalizeSemester(value, index) {
    const semester = { ...emptySemester(`Semestre ${index + 1}`, `semestre-${index + 1}`), ...clone(value) };
    for (const key of ['subjects', 'archivedSubjects', 'topics', 'archivedTopics', 'tasks', 'exams', 'sessions', 'difSubjects', 'difEntries']) {
        if (!Array.isArray(semester[key])) throw new Error(`Lista inválida: ${key}`);
    }
    if (!semester.weekly || typeof semester.weekly !== 'object' || !semester.notes || typeof semester.notes !== 'object') {
        throw new Error('Plano ou anotações inválidos');
    }
    [...semester.subjects, ...semester.archivedSubjects].forEach(subject => {
        if (!AREAS[subject.area]) subject.area = defaultArea(subject);
    });
    return semester;
}
function migrateData(value) {
    if (value.schemaVersion === 2 && Array.isArray(value.semesters) && value.semesters.length) {
        const db = { ...clone(value), semesters: value.semesters.map(normalizeSemester) };
        if (!db.semesters.some(s => s.id === db.activeSemesterId)) db.activeSemesterId = db.semesters[0].id;
        return db;
    }
    if (value.schemaVersion || !Array.isArray(value.subjects) || !Array.isArray(value.topics)) throw new Error('Save inválido ou versão não suportada');
    const semester = normalizeSemester({ ...value, id: 'semestre-2026-2', name: '2026 · 2º semestre' }, 0);
    // A atualização do plano acontece uma única vez, na migração do legado.
    const extras = [
        ['design-projetual', 'Pensamento projetual e processo criativo', '💡', 'interior'],
        ['design-estetica', 'Estética, linguagem e história das artes', '🏛️', 'interior'],
        ['design-expressao', 'Expressão e linguagens visuais', '🎨', 'interior'],
        ['artes', 'Artes', '🖌️', 'interior'],
        ['simulado', 'Simulado', '📝', 'mediciner']
    ];
    extras.forEach(([id, name, emoji, area], i) => {
        if (!semester.subjects.some(s => s.id === id)) semester.subjects.push({ id, name, emoji, area, color: COLS[i] });
    });
    semester.weekly = clone(DW);
    return { schemaVersion: 2, activeSemesterId: semester.id, semesters: [semester] };
}
function init() {
    let raw;
    try { raw = localStorage.getItem(STORAGE_KEY); }
    catch (error) { storageAvailable = false; }
    try {
        DB = migrateData(raw ? JSON.parse(raw) : INITIAL_SAVE);
    } catch (error) {
        document.getElementById('p-hoje').innerHTML = '<div class="card"><h2>Não foi possível abrir seus dados</h2><p>O conteúdo salvo foi preservado. Exporte uma cópia para recuperar seus registros.</p><button class="btn" id="recover-save">Baixar cópia dos dados</button></div>';
        document.getElementById('recover-save').onclick = () => downloadFile(raw || '', 'teba-recuperacao.json', 'application/json');
        document.querySelectorAll('.tab, [data-action], #semester-select').forEach(el => { el.disabled = true; });
        setSyncLbl('dados precisam de recuperação', false);
        return;
    }
    S = DB.semesters.find(s => s.id === DB.activeSemesterId);
    if (raw && !JSON.parse(raw).schemaVersion) {
        try { localStorage.setItem(BACKUP_KEY, raw); } catch (error) { /* O original ainda está em STORAGE_KEY. */ }
    }
    renderSemesterPicker();
    rHoje();
    saveNow();
}
function save() { saveNow(); }
function saveNow() {
    if (!DB) return;
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(DB));
        storageAvailable = true;
        setSyncLbl('salvo neste navegador ✓', true);
        document.getElementById('save-warning').hidden = true;
    } catch (error) {
        storageAvailable = false;
        setSyncLbl('não foi possível salvar', false);
        document.getElementById('save-warning').hidden = false;
    }
}

// As alterações são gravadas imediatamente por save(); não há gravação tardia
// ao fechar a aba que possa sobrescrever o trabalho feito em outra aba.
