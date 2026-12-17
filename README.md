# Bastos Drive Flow

Cria um website completo, moderno, profissional e totalmente funcional para a Escola de Condução Bastos, localizada no Porto, em Português de Portugal. O website deve ser totalmente responsivo para computador, tablet e telemóvel, com um design moderno e premium inspirado em marcas como Mercedes, BMW ou Tesla, utilizando tons de branco, azul, cinzento e detalhes elegantes.

O objetivo é criar um sistema completo de gestão da escola, onde os alunos possam marcar aulas e a administração possa gerir toda a escola.

Página Inicial

Criar uma homepage moderna contendo:

 Logótipo da Escola de Condução Bastos.

 Banner principal.

 História e apresentação da escola.

 Categorias de carta disponíveis.

 Contactos.

 Horário de funcionamento.

 Google Maps.

 Botão "Marcar Aula".

 Botão "Área da Escola".

Marcar Aula

Ao clicar em "Marcar Aula", o utilizador escolhe:

 Aula Teórica

 Aula Prática

Antes de continuar deverá preencher obrigatoriamente:

 Nome Completo

 NIF

O sistema deve procurar automaticamente estes dados na base de dados.

Caso o aluno exista, permite continuar.

Caso contrário mostrar:

"Aluno não encontrado. Contacte a secretaria da Escola de Condução Bastos."

Aulas Teóricas

As aulas teóricas possuem horários fixos.

Manhã

Segunda-feira

Quarta-feira

Sexta-feira

11:00 às 13:00

Tarde

Segunda-feira

Terça-feira

Quarta-feira

Quinta-feira

16:00 às 18:00

Pós-Laboral

Terça-feira

Quinta-feira

18:00 às 20:00

O sistema deve:

Mostrar apenas horários disponíveis.

Não permitir marcações com menos de 24 horas de antecedência.

Não permitir marcações duplicadas.

Não permitir horários completos.

Quando confirmar a marcação:

A aula fica automaticamente confirmada.

Mostrar:

"A sua aula teórica foi marcada com sucesso."

Os instrutores não intervêm nas aulas teóricas.

Aulas Práticas

Após validar Nome e NIF, o aluno escolhe:

 Data

 Hora

 Instrutor

Os instrutores são:

 António Magalhães

 Joana Brito

 Joel Sousa

 Pedro Santos

O sistema apenas apresenta os horários disponíveis do instrutor escolhido.

Antes de confirmar aparece o seguinte aviso:

"A marcação da aula prática constitui apenas um pedido de agendamento. A aula apenas ficará confirmada após aprovação do instrutor escolhido. Caso seja recusada deverá selecionar outro horário."

O utilizador deverá aceitar este aviso antes de continuar.

Após confirmar:

O estado da aula fica:

Pendente

Mostrar:

"O pedido foi enviado ao instrutor. Aguarde confirmação."

Área do Instrutor

Cada instrutor possui a sua própria conta.

Cada instrutor apenas pode visualizar:

 As suas aulas práticas.

 Os pedidos pendentes.

 A sua agenda.

Nunca pode visualizar alunos ou aulas de outros instrutores.

Cada pedido mostra:

Nome do aluno

Categoria

Data

Hora

Estado

Existem apenas dois botões:

🟢 Aceitar

🔴 Recusar

Se aceitar:

O estado passa para:

Aceite

O aluno passa a visualizar:

"A sua aula prática foi confirmada pelo instrutor."

Se recusar:

O estado passa para:

Recusada

O aluno visualiza:

"O instrutor recusou a sua marcação. Escolha outro horário disponível."

O instrutor não pode alterar nem criar marcações.

Apenas aceitar ou recusar pedidos.

Administração

Criar uma área exclusiva para administradores.

O administrador pode:

Adicionar alunos.

Editar alunos.

Eliminar alunos.

Adicionar instrutores.

Editar instrutores.

Eliminar instrutores.

Criar horários.

Editar horários.

Eliminar horários.

Criar vagas para aulas práticas.

Cancelar aulas.

Alterar qualquer marcação.

Pesquisar alunos.

Pesquisar por Nome.

Pesquisar por NIF.

Pesquisar por Número de Processo.

Pesquisar por Instrutor.

Ver estatísticas.

Exportar dados.

Base de Dados

Criar automaticamente as seguintes tabelas.

Alunos

 ID

 Nome Completo

 NIF

 Telefone

 Email

 Morada

 Categoria

 Instrutor Atribuído

 Número de Processo

 Data de Inscrição

 Estado

 Observações

Instrutores

 ID

 Nome

 Telefone

 Email

 Estado

Horários Práticos

 ID

 Instrutor

 Dia

 Hora

 Disponível

Aulas

 ID

 Aluno

 Instrutor

 Tipo

 Data

 Hora

 Estado

 Observações

Estados possíveis:

 Pendente

 Aceite

 Recusada

 Concluída

 Cancelada

Administradores

 ID

 Nome

 Email

 Password

 Função

Dashboard

Criar um painel moderno com gráficos.

Mostrar:

 Número total de alunos.

 Número de instrutores.

 Número de aulas teóricas.

 Número de aulas práticas.

 Número de aulas pendentes.

 Número de aulas recusadas.

 Número de aulas confirmadas.

 Horários livres.

 Horários ocupados.

 Taxa de ocupação.

Pesquisa

Permitir pesquisa por:

 Nome.

 NIF.

 Número de Processo.

 Instrutor.

 Categoria.

 Telefone.

Interface

Criar uma interface extremamente moderna.

Adicionar:

 Tema Claro.

 Tema Escuro.

 Loading Screens.

 Animações suaves.

 Mensagens de sucesso.

 Mensagens de erro.

 Confirmações antes de eliminar dados.

 Ícones modernos.

 Calendário moderno.

Tecnologias

Utilizar:

 React

 TypeScript

 Tailwind CSS

 Firebase

 Firestore

 Firebase Authentication

 Firebase Storage

 Firebase Hosting

Segurança

Validar Nome e NIF antes de permitir qualquer marcação.

Não permitir marcações duplicadas.

Não permitir marcações com menos de 24 horas de antecedência.

Proteger totalmente a área da administração.

Proteger totalmente a área dos instrutores.

Cada instrutor apenas pode visualizar os pedidos das suas próprias aulas práticas.

Funcionalidades Extra

Adicionar:

 Notificações automáticas no painel quando uma aula prática é aceite ou recusada.

 Filtros por data e instrutor.

 Agenda em formato calendário.

 Pesquisa instantânea.

 Design rápido e otimizado.

 Código limpo e organizado.

 Preparado para adicionar notificações por email ou SMS no futuro.

 Preparado para transformar o website numa aplicação (PWA).

Objetivo Final

Criar um sistema profissional, elegante e pronto para utilização real na Escola de Condução Bastos. Os alunos devem conseguir marcar aulas teóricas automaticamente e solicitar aulas práticas escolhendo um instrutor. As aulas práticas ficam pendentes até que o respetivo instrutor entre na sua área privada e apenas possa Aceitar ou Recusar o pedido. O administrador gere toda a escola através de um painel completo, enquanto os instrutores apenas gerem os pedidos das suas próprias aulas práticas. O projeto deve ser totalmente funcional, com todas as páginas, base de dados, autenticação, relações entre tabelas, calendário, interface moderna e preparado para produção.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://escoladeconducaobastos.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/ee7274d2-4b1a-41b5-bdc4-b530fde53e2b).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
