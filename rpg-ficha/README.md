# RPG DUDA

Site de ficha de RPG em React + Vite + Tailwind, com Supabase (login, banco e fotos) e pronto para a Vercel.

Abas: **Ficha** (foto, informações, atributos, status, **cartão em PNG** e **exportar/importar**), **Equipamentos** (com imagem), **Magias**, **Passivas**, **Aliados** (fotos e anotações), **Lore** (história e registros) e **Dados** (rolador com histórico). Players também ganham **NPCs da mesa** quando o mestre compartilha algum.

**Pesquisa:** a barra no topo procura em toda a ficha (informações, elementos, atributos, equipamentos, magias, passivas, aliados e lore), ignorando acentos. Clicar num resultado abre a aba e rola até o item.

**Adicionar elementos:** na aba Ficha, o card **Elementos** adiciona/remove elementos (Fogo, Luz...) e o botão **+ Atributo** cria atributos personalizados, além dos padrões. Fichas antigas continuam funcionando.

**Nome do player:** no primeiro acesso o site pergunta o nome de quem joga (separado do nome do personagem), antes de mostrar a ficha. Depois de preenchido a pergunta não volta; dá para mudar na aba Ficha > Informações.

## Novidades (mestre, NPCs, molduras e dados)

**Molduras de foto.** Em qualquer foto (personagem, equipamento, aliado, NPC) aparecem bolinhas de moldura: Padrão, Ouro, Gótica, Sangue, Arcano, Pergaminho e Prata. A moldura vai junto no exportar/importar e no cartão em PNG. Para criar outra: estilo `.frame-nome` em `src/index.css` + uma linha em `FRAMES` (`src/types.ts`).

**Cartão do personagem.** Na aba Ficha, **Baixar cartão (PNG)** gera um cartão com foto emoldurada, nome, classe, player e barras de status.

**NPCs e Bosses (só o mestre).** No painel: **NPCs e Bosses**.
- **Criar NPCs** em lote: nome, tipo (NPC, Boss, Inimigo, Aliado), quantidade de 1 a 30 (sai “Goblin 1, Goblin 2…”), vida máxima e, se quiser, a partir de uma cópia de outro NPC.
- Cada NPC é uma **ficha completa e independente** (mesmas abas da ficha dos players), com a aba extra **🗝️ Notas do mestre**, que fica em tabela separada e nunca chega aos players.
- No cartão da lista: **vida rápida** (−5, −1, +1, +5), duplicar (com quantidade de cópias), compartilhar e excluir. Seleção múltipla para compartilhar ou excluir vários de uma vez; filtros por tipo e busca.
- **Compartilhar**: escolha quais players veem o NPC. Eles o enxergam na aba **🎭 NPCs da mesa**, em somente leitura. Só o mestre edita.

**Dados.** A aba **🎲 Dados** rola d4 a d100 ou expressões como `2d6+3`, com quantidade, modificador, motivo e vantagem/desvantagem no d20. Cada player vê o próprio histórico; o mestre vê o da mesa toda. Dentro da ficha de um NPC, a rolagem sai com o nome do NPC.

**Mesa ao vivo (mestre).** Mostra a vida/mana/estamina de cada player em tempo real, o histórico de dados da mesa e um rolador do mestre.

> Depois de atualizar o código, rode o `supabase.sql` de novo (é seguro repetir): o bloco final **NPCs, DADOS E MESA AO VIVO** cria as tabelas novas e liga o tempo real.

**Fundo animado.** O GIF `public/fundo.gif` aparece atrás de todas as telas. O botão 🌌 no canto inferior direito liga e desliga (a escolha fica salva no navegador). Para trocar a imagem, substitua o arquivo mantendo o nome.

**Banner.** A imagem `public/banner.jpg` aparece na tela de login, na tela do nome do player, no painel do mestre e no topo da ficha (componente `src/components/Banner.tsx`). Para trocar, substitua o arquivo mantendo o nome.

## Modo mestre

Rode o bloco **MODO MESTRE** do `supabase.sql` (já deixa `ronandasilva0983@gmail.com` e `duda2007udi@gmail.com` como mestres; a conta precisa existir antes, então crie-a no site e rode o bloco depois, ou rode só o último `insert`). Quem é mestre vê, ao entrar, o **Painel do Mestre** (Mesa ao vivo, Fichas dos players, NPCs e Bosses, Minha ficha):

- **Minha ficha**: abre a ficha do mestre; o botão **Voltar** retorna ao painel.
- **Fichas dos players**: lista todas as fichas (com pesquisa por player, personagem, raça ou classe; e-mails não aparecem). Abrir uma permite **ver e editar**; **Voltar** leva à lista.

Para adicionar outro mestre: `insert into public.rpg_mestres (user_id) select id from auth.users where email = 'email@exemplo.com';`. Players comuns continuam indo direto à própria ficha e só enxergam a própria (garantido pelo Row Level Security).

## Exportar e importar ficha

Na aba **Ficha**, no card **Exportar e importar**:

- **Exportar ficha** baixa um arquivo `.json` com a ficha inteira. As fotos (personagem, equipamentos e aliados) vão dentro do arquivo, então ele funciona mesmo se as fotos originais forem apagadas.
- **Importar ficha** lê um arquivo exportado, pede confirmação e **substitui** a ficha atual. As fotos do arquivo são reenviadas para o Storage da conta que está importando. Arquivos inválidos são recusados com uma mensagem.

Cada conta tem uma única ficha, então exporte antes de importar se quiser guardar a atual.

## 1. Supabase

1. No painel do projeto, abra **SQL Editor > New query**, cole o conteúdo de `supabase.sql` e clique em **Run**.
   Isso cria a tabela `rpg_fichas` (uma ficha por usuário) e o bucket `rpg-fotos` para as fotos.
2. Em **Authentication > Providers**, deixe **Email** ligado. Para entrar sem confirmar e-mail, desligue **Confirm email**.
3. Em **Project Settings > API**, copie a **Project URL** e a chave **anon public**.

## 2. Rodar no computador

```bash
cp .env.example .env     # preencha as duas variáveis com os dados do passo 1.3
npm install
npm run dev
```

Abra o endereço mostrado, clique em **Criar conta** e depois em **Entrar**.

## 3. Publicar na Vercel

1. Suba a pasta para um repositório no GitHub (o `.env` não vai junto, ele está no `.gitignore`).
2. Na Vercel: **Add New > Project**, escolha o repositório. O framework **Vite** é detectado sozinho.
3. Em **Environment Variables**, cadastre `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` com os mesmos valores do `.env`.
4. Clique em **Deploy**.
5. No Supabase, em **Authentication > URL Configuration**, coloque o endereço da Vercel em **Site URL**.

## Segurança

A chave `anon public` pode ficar no site: quem protege os dados é o Row Level Security do `supabase.sql`.
Cada conta só lê e altera a própria ficha. Depois de criar a sua conta, se quiser impedir novos cadastros,
desligue **Allow new users to sign up** em **Authentication > Sign In / Providers**.

## Como mexer no código

- Busca: `src/components/SearchBar.tsx` (função `search`).
- Atributos e barras de status: lista `ATTRS` e `VITALS` em `src/types.ts`.
- Imagem nos itens de uma lista: passe `withImage` ao `EntryPage` em `src/App.tsx` (hoje só Equipamentos usa).
- Formato do arquivo exportado e validação da importação: `src/lib/backup.ts`.
- Nova aba: crie a página em `src/pages` e adicione uma linha em `TABS` no `src/App.tsx` (o campo `show` controla para quem ela aparece).
- Dados: `src/lib/dice.ts` (lógica), `src/components/Roller.tsx` e `RollFeed.tsx` (telas). Cartão PNG: `src/lib/card.ts`.
- Visual dos cards e botões: `src/components/ui.tsx`.
