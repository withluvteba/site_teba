# Rotina da Teba ♡

Plano de estudos com semestres, matérias, semana editável e progresso por área. Abra `index.html` no navegador, mantendo as pastas do projeto junto dele. Não precisa instalar dependências, fazer login ou subir um arquivo.

## Como usar

- **Meu semestre:** selecione uma etapa anterior ou clique em **Novo semestre**. Um semestre novo começa vazio; opcionalmente, reutilize apenas as matérias e a distribuição semanal da etapa atual. Tópicos, notas, tarefas, provas, dificuldades e sessões são independentes por semestre.
- **Matérias:** adicione uma matéria, escolha **mediciner** ou **interior designer**, a cor e os dias de estudo. Abra a matéria para editar, adicionar tópicos ou retirar. Retirar preserva os registros e permite restaurar a matéria ao final da lista; ao restaurar, escolha seus dias novamente.
- **Semana:** o botão **Editar** de cada dia permite marcar ou desmarcar matérias. Domingo também pode ter estudo. Desmarcar todas deixa o dia livre.
- **Adicionar:** registre tópicos, tarefas, provas, sessões e dificuldades. Sessões aceitam uma data específica e podem ser editadas ou excluídas na Agenda.
- **Progresso:** escolha a área. Os totais e os gráficos diário, semanal, mensal e histórico mostram apenas essa área no semestre selecionado. As sessões de matérias retiradas continuam contando no histórico.
- **Exportar:** baixe todos os semestres em JSON, CSV ou Excel. O JSON contém o documento completo; o CSV reúne os registros numa tabela; o Excel organiza os tipos de registro em abas.

## Salvamento e dados iniciais

O aplicativo grava automaticamente um documento **JSON no armazenamento local do navegador**, na chave `teba-rotina-data`. O indicador confirma quando a gravação funcionou. Se o armazenamento estiver bloqueado ou cheio, aparece um aviso para exportar antes de fechar.

Não há backend: o site não grava alterações diretamente em arquivos do computador e não sincroniza dispositivos. Limpar os dados do navegador remove o salvamento local. A exportação JSON é uma cópia completa para guardar fora do navegador; não existe fluxo de upload/restauração de arquivos na interface.

O arquivo fornecido, `teba-save-2026-09-09.json`, foi preservado em `data/teba-save-inicial.json`. A primeira abertura usa seus 13 registros de matérias e 67 tópicos, acrescenta as cinco novas matérias e aplica o plano semanal solicitado. Os dados já existentes no navegador têm prioridade sobre essa base.

Saves antigos são migrados uma única vez para o semestre **2026 · 2º semestre**. A migração preserva tópicos e registros, aplica o novo plano semanal e tenta guardar uma cópia do documento anterior em `teba-rotina-data-antes-dos-semestres`. Se o JSON não puder ser lido, o aplicativo preserva o conteúdo e oferece baixá-lo para recuperação.

Artes e disciplinas de design começam em **interior designer**; simulado e matérias de preparação para o vestibular começam em **mediciner**. A classificação é editável em Matérias. Alterar a área reclassifica também o histórico daquela matéria.

## Arquivos

| Arquivo | Responsabilidade |
| --- | --- |
| `index.html` | Estrutura, formulários, modais e símbolos SVG. |
| `css/styles.css` | Aparência, componentes e adaptação ao celular. |
| `js/dados.js` | Paleta, dias da semana e novo plano semanal padrão. |
| `data/teba-save-inicial.json` | Cópia do JSON fornecido. Não é regravada pelo aplicativo. |
| `js/save-inicial.js` | Mesma base como constante JavaScript, permitindo abrir o HTML sem servidor. |
| `js/armazenamento.js` | Estado, migração, salvamento e tratamento de falhas. |
| `js/semestres.js` | Criação e seleção de semestres, gestão de matérias e edição semanal. |
| `js/exportacao.js` | Downloads JSON, CSV UTF-8 e XLSX. |
| `js/progresso.js` | Totais e gráficos filtrados por área. |
| `js/app.js` | Renderização das demais abas e operações do legado. |
| `js/eventos.js` | Ações fixas da página e inicialização. |
| `js/vendor/` | SheetJS, usado localmente para exportar Excel, e sua licença. |
| `tests/app.test.cjs` | Testes de interface, persistência, migração e arquivos exportados. |

Os scripts compartilham funções globais e devem manter a ordem no final do HTML. `DB` é o documento com todos os semestres; `S` aponta para o semestre selecionado. O salvamento grava `DB` inteiro. As funções de renderização do legado ainda geram trechos de HTML dinamicamente em JavaScript.

Ao editar a base inicial manualmente, gere novamente `js/save-inicial.js` a partir de `data/teba-save-inicial.json`. Alterar essa base não substitui os dados já salvos no navegador.

## Validação

Os testes usam Node, Playwright e um navegador Chromium. Com Playwright instalado, execute `node tests/app.test.cjs`. Opcionalmente, defina `PLAYWRIGHT_MODULE` com o caminho para o pacote e `BROWSER_PATH` com o executável do navegador instalado.

O teste usa perfis isolados, bloqueia a rede para verificar funcionamento offline, cria registros de teste, lê os downloads e verifica as sete abas em desktop e celular. Os arquivos exportados e capturas ficam em uma pasta temporária informada ao final.

As fontes do Google Fonts continuam opcionais; sem internet, o navegador usa alternativas locais. A exportação Excel funciona offline porque a biblioteca está incluída no projeto.
