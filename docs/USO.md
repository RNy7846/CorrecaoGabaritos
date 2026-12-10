# Manual de uso

O mesmo site tem dois modos, um para cada parte do trabalho:

- **Coordenação:** cadastra as turmas, cria as avaliações, imprime os cartões dos estudantes e envia
  o arquivo de cada avaliação para o professor.
- **Professor:** recebe esse arquivo, corrige os cartões (pela câmera ou por fotos) e baixa a
  planilha de notas para entregar.

Na primeira vez que o site é aberto num aparelho, ele pergunta qual é o modo. Dá para trocar depois
em Configurações > Modo de uso, sem perder nada.

Os dados ficam só no aparelho (no navegador) onde foram criados. O que liga a coordenação ao professor
é o arquivo da avaliação. Faça backup de vez em quando (item 11).

# Coordenação

## 1. Cadastrar os estudantes

As turmas 1º A, 1º B, 1º C, 2º A, 2º B, 2º C, 3º A, 3º B e 3º C já existem.

- Planilha com todas as turmas: Turmas > Importar planilha de todas as turmas. A planilha precisa de
  uma coluna com o nome e outra com a turma (aceita "1A", "1º A", "1° ano A", "2 ANO - B" etc.). A
  matrícula é opcional. O app reconhece as colunas, mostra a lista para conferir (dá para corrigir
  na hora) e importa. Aceita XLSX, XLS e CSV.
- Uma turma só: abra a turma e use Importar planilha (basta a coluna de nomes) ou Adicionar estudante.
- Para trocar um estudante de turma ou corrigir o nome, clique no lápis ao lado dele.

## 2. Criar a avaliação

Em Avaliações > Nova avaliação, informe nome, disciplina, turma(s), quantidade de questões e de
alternativas. O padrão é nota de 0 a 10 com uma casa decimal. Outra escala, arredondamento e
instruções extras ficam em Opções avançadas.

## 3. Etapa Cartões

Clique em Gerar cartões e depois em Baixar PDF para imprimir. Imprima em A4, tamanho real (100%).

Oriente os estudantes a pintar a bolha inteira com caneta azul ou preta (ou lápis escuro), uma por
questão, sem dobrar o cartão e sem riscar os quadrados pretos nem o QR Code.

Se um cartão se perder, use Nova via. O cartão antigo deixa de valer (e o arquivo do professor precisa
ser enviado de novo, veja o item 5).

## 4. Etapa Gabarito (opcional)

Se a coordenação já tiver as respostas corretas, pode cadastrá-las aqui para irem junto no arquivo.
Se não, o professor cadastra no aparelho dele. O jeito de preencher está no item 7.

## 5. Etapa Envio

Gera o arquivo da avaliação para o professor (um arquivo `.json` pequeno).

- Escolha a turma no seletor quando cada turma tiver um professor diferente, ou "Todas" para mandar
  tudo num arquivo só.
- Clique em Baixar arquivo para o professor e mande o arquivo pelo WhatsApp, e-mail ou pendrive. No
  celular aparece também o botão Compartilhar.
- O arquivo leva os nomes dos estudantes e os códigos dos cartões (sem fotos e sem notas). Envie só
  para o professor responsável.
- Se depois do envio forem gerados cartões novos ou uma nova via, gere e envie o arquivo de novo. O
  professor só precisa recebê-lo outra vez; as correções dele continuam lá.

# Professor

## 6. Receber a avaliação

Abra o site (no computador ou no celular), escolha o modo Professor e clique em Receber avaliação.
Escolha o arquivo que a coordenação mandou. A avaliação aparece na lista, com as turmas e os
estudantes. Receber outro arquivo da mesma avaliação (de outra turma, por exemplo) junta tudo na
mesma avaliação.

## 7. Etapa Gabarito

Se o gabarito não veio no arquivo, cadastre aqui. Clique na alternativa certa de cada questão ou
digite a sequência (por exemplo `ACEBDABCDE`) em Preenchimento rápido e clique em Aplicar.
Ctrl+clique aceita mais de uma resposta. Também é possível mudar o valor de uma questão ou anulá-la.
Clique em Salvar gabarito. Se o gabarito for alterado depois, as notas são recalculadas.

## 8. Etapa Correção

Há duas formas de enviar os cartões.

**Pela câmera (mais rápido).** Clique em Abrir câmera. Na primeira vez o navegador pede permissão
para usar a câmera; clique em Permitir. Depois é só ir passando os cartões, um de cada vez, na frente
da câmera:

- Quando o app reconhece o cartão, o nome do estudante aparece no topo e a folha fica contornada.
- Com a folha inteira na imagem (os 4 quadrados pretos aparecendo) e parada por um instante, a foto é
  tirada sozinha, com um bipe. Aí é só trocar pelo próximo cartão.
- Se um cartão já foi fotografado, o app avisa e não tira outra foto. Para fotografar de novo mesmo
  assim, use o botão redondo.
- O botão Automático/Manual liga e desliga a foto automática. No modo manual, use o botão redondo (ou
  a barra de espaço no computador).
- A lista ao lado (no celular, no botão com os números) mostra os cartões já fotografados, com a
  situação de cada um, e os estudantes que ainda faltam.
- No celular aparecem também os botões de lanterna e de trocar de câmera, quando o aparelho permite.
- Se aparecer "Cartão não encontrado neste aparelho", o cartão é de uma turma ou avaliação cujo
  arquivo ainda não foi recebido.

A câmera só funciona com o site aberto pelo endereço https (como o do GitHub Pages).

**Por arquivo.** Fotografe cada cartão: folha inteira, com os 4 quadrados pretos aparecendo, de frente
e sem sombra forte. Arraste as fotos para a área de envio (também aceita PDF escaneado).

Nos dois casos a correção roda sozinha e você pode continuar usando o app.

A lista mostra o que precisa da sua atenção:

- Revisar: marcação dupla, fraca, incompleta, rasura ou leitura incerta. Abra, compare com a foto e
  clique na resposta certa (Ctrl+clique registra marcação dupla; "branco" significa em branco; o botão
  com o sinal de visto aceita a sugestão). Próximo para revisar vai para o seguinte.
- Identificar: o QR não foi lido. Escolha o estudante pelo nome impresso no cartão.
- Foto repetida: a mesma foto ou o mesmo estudante foi enviado de novo. Escolha qual vale.
- Erro: a mensagem explica o motivo (por exemplo, cartão de outra avaliação ou foto sem os quadrados).
  Tente de novo ou envie outra foto.

## 9. Etapa Notas

Mostra a nota de cada estudante, a média, a maior e a menor nota. Para mudar uma nota (por exemplo,
depois de um recurso), clique no lápis e escreva o motivo. A nota calculada fica guardada no histórico.

Baixar planilha (Excel) gera uma aba por turma (com filtros, situação e a resposta de cada questão),
uma aba de resumo e o gabarito. Também há a opção CSV. É essa planilha que vai para a coordenação.

# Para os dois modos

## 10. Ajustes da avaliação

O botão Ajustes, no canto superior direito, permite editar os dados, apagar as fotos, excluir a
avaliação e ver o histórico de alterações. Na coordenação há também Duplicar avaliação, para
reaplicar a prova.

## 11. Backup

Em Configurações > Baixar backup completo, o app gera um arquivo .zip com tudo o que está no aparelho.
Guarde em um pendrive ou no Google Drive, por exemplo. Para recuperar os dados ou passar para outro
aparelho, use Restaurar backup (isso substitui os dados do aparelho). O app avisa quando o último
backup tiver mais de 14 dias.

## 12. Antes de usar numa prova real

Faça um teste: a coordenação imprime 3 ou 4 cartões e envia o arquivo; o professor preenche alguns
com caneta e outros com lápis (incluindo uma marcação dupla e uma em branco), corrige pela câmera e
confere o resultado.
