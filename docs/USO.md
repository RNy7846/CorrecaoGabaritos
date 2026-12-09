# Manual de uso

O aplicativo tem três menus: Avaliações, Turmas e Configurações. Tudo fica salvo no navegador deste
computador, então faça backup de vez em quando (item 8).

## 1. Cadastrar os estudantes

As turmas 1º A, 1º B, 1º C, 2º A, 2º B, 2º C, 3º A, 3º B e 3º C já existem.

- Planilha com todas as turmas: Turmas > Importar planilha de todas as turmas. A planilha precisa de
  uma coluna com o nome e outra com a turma (aceita "1A", "1º A", "1° ano A", "2 ANO - B" etc.). A
  matrícula é opcional. O app reconhece as colunas, mostra a lista para conferir (dá para corrigir
  na hora) e importa. Aceita XLSX, XLS e CSV.
- Uma turma só: abra a turma e use Importar planilha (basta a coluna de nomes) ou Adicionar estudante.
- Para trocar um estudante de turma ou corrigir o nome, clique no lápis ao lado dele.

## 2. Criar a avaliação

Em Avaliações > Nova avaliação, informe nome, turma(s), quantidade de questões e de alternativas.
O padrão é nota de 0 a 10 com uma casa decimal. Outra escala, arredondamento, questões anuladas e
instruções extras ficam em Opções avançadas.

## 3. Etapa 1: Gabarito

Clique na alternativa certa de cada questão ou digite a sequência (por exemplo `ACEBDABCDE`) em
Preenchimento rápido e clique em Aplicar. Ctrl+clique aceita mais de uma resposta. Também é possível
mudar o valor de uma questão ou anulá-la. Clique em Salvar gabarito. Se o gabarito for alterado
depois, as notas são recalculadas.

## 4. Etapa 2: Cartões

Clique em Gerar cartões e depois em Baixar PDF para imprimir. Imprima em A4, tamanho real (100%).

Oriente os estudantes a pintar a bolha inteira com caneta azul ou preta (ou lápis escuro), uma por
questão, sem dobrar o cartão e sem riscar os quadrados pretos nem o QR Code.

Se um cartão se perder, use Nova via. O cartão antigo deixa de valer.

## 5. Etapa 3: Correção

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

A câmera só funciona com o site aberto pelo endereço https (como o do GitHub Pages).

**Por arquivo.** Fotografe cada cartão com o celular: folha inteira, com os 4 quadrados pretos
aparecendo, de frente e sem sombra forte. Passe as fotos para o computador e arraste para a área de
envio (também aceita PDF escaneado).

Nos dois casos a correção roda sozinha e você pode continuar usando o app.

A lista mostra o que precisa da sua atenção:

- Revisar: marcação dupla, fraca, incompleta, rasura ou leitura incerta. Abra, compare com a foto e
  clique na resposta certa (Ctrl+clique registra marcação dupla; "branco" significa em branco; o botão
  com o sinal de visto aceita a sugestão). Próximo para revisar vai para o seguinte.
- Identificar: o QR não foi lido. Escolha o estudante pelo nome impresso no cartão.
- Foto repetida: a mesma foto ou o mesmo estudante foi enviado de novo. Escolha qual vale.
- Erro: a mensagem explica o motivo (por exemplo, cartão de outra avaliação ou foto sem os quadrados).
  Tente de novo ou envie outra foto.

## 6. Etapa 4: Notas

Mostra a nota de cada estudante, a média, a maior e a menor nota. Para mudar uma nota (por exemplo,
depois de um recurso), clique no lápis e escreva o motivo. A nota calculada fica guardada no histórico.

Baixar planilha (Excel) gera uma aba por turma (com filtros, situação e a resposta de cada questão),
uma aba de resumo e o gabarito. Também há a opção CSV.

## 7. Ajustes da avaliação

O botão Ajustes, no canto superior direito, permite editar os dados, duplicar a avaliação (para
reaplicar a prova), apagar as fotos, excluir a avaliação e ver o histórico de alterações.

## 8. Backup

Em Configurações > Baixar backup completo, o app gera um arquivo .zip com tudo. Guarde em um pendrive
ou no Google Drive, por exemplo. Para usar em outro computador ou recuperar os dados, use Restaurar
backup. O app avisa quando o último backup tiver mais de 14 dias.

## 9. Usar no celular

O site também funciona no navegador do celular, mas cada aparelho tem os seus próprios dados. Para
corrigir pelo celular, as avaliações e os cartões precisam estar nele: gere o backup no computador e
use Restaurar backup no celular (ou faça tudo pelo celular). Atenção: restaurar um backup substitui
os dados do aparelho, então depois de corrigir no celular, leve o backup dele de volta para o
computador antes de mexer em outra coisa por lá.

Uma alternativa simples é usar uma webcam no próprio computador, apontada para a mesa.

## 10. Antes de usar numa prova real

Faça um teste: imprima 3 ou 4 cartões, preencha alguns com caneta e outros com lápis (incluindo uma
marcação dupla e uma em branco), fotografe com o seu celular e confira o resultado na etapa Correção.
