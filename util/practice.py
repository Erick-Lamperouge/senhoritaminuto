"""Worked examples to reproduce with the public tools. No visitor input is recorded."""
from html import escape

# Heading, concrete problem, comparison, how to interpret the result.
CASES = {
 'wordpdf': (
  ('O currículo ficou bonito. Cadê o telefone?',
   'Ana mandou o currículo com o ramal 204 bem no alto. Abra os dois modelos no Word. No A, o contato está no cabeçalho da página. No B, Ana colocou a mesma linha logo depois do cargo.',
   'Modelo A · o ramal ficou de fora|Modelo B · o ramal apareceu na primeira página',
   'Converta um arquivo de cada vez e procure o número na prévia. O conversor lê o corpo do documento e refaz a página. Se o telefone sumir, mova a linha no original. Quando precisar manter cabeçalho, margens e quebras exatamente como estavam, exporte o PDF no programa em que escreveu o currículo.'),
  ('The résumé looks fine. Where did the phone number go?',
   'Ana put extension 204 at the top of her résumé. Open both Word files. In A, the contact line is in the page header. In B, it sits just below her job title in the body.',
   'File A · the extension disappeared|File B · the extension appeared on page one',
   'Convert one file at a time and look for the number in Preview. This tool reads the document body and lays out a new page. Move the contact line in the original if it disappears. To preserve headers, margins and page breaks exactly, export a PDF from the program you wrote the résumé in.')),
 'juntarpdf': (
  ('Por que o anexo ficou na frente da proposta?',
   'A pessoa que vai aprovar a reforma quer ver o valor primeiro. Escolha o croqui B antes da proposta A, como se tivesse recebido os arquivos fora de ordem. Olhe a lista antes de juntar.',
   'Página 1 · proposta 018, total de R$ 1.800,50|Página 2 · croqui da sala de 12 m²',
   'Use a seta para subir a proposta ou descer o croqui. Junte os arquivos e compare a prévia com a sequência acima. Uma página saiu errada dentro do primeiro arquivo? Corrija a sequência em Organizar PDF antes de juntar. Aqui cada documento entra inteiro.'),
  ('Why is the attachment in front of the quote?',
   'The person approving the work wants to see the cost first. Select sketch B before quote A, as if the files arrived out of order. Check the list before merging.',
   'Page 1 · quote 018, total R$ 1,800.50|Page 2 · the sketch of the 12 m² room',
   'Move the quote up or the sketch down. Merge the two files and check the preview against the order above. If a page is out of order inside one file, fix that file in Organize PDF first. This tool moves whole documents.')),
 'comprimirpdf': (
  ('O formulário aceita até 100 kB. Qual cópia vai?',
   'Baixe o orçamento em imagem e comprima o mesmo original duas vezes, uma em cada modo. Anote o tamanho das cópias antes de olhar a porcentagem de redução. Eis o que aconteceu no nosso teste.',
   'Original · 438,91 kB|Equilibrada · 79,10 kB|Maior redução · 32,29 kB',
   'As duas passaram pelo limite. Eu começaria pela equilibrada. Amplie a linha do assentamento e veja se ainda dá para ler R$ 48,85. Para um limite de 50 kB, só a menor passou neste teste. Os tamanhos podem variar no seu navegador. Guarde o original se precisar pesquisar o texto, usar links ou preencher campos.'),
  ('The form accepts 100 kB. Which copy should you send?',
   'Download the image-based quote. Compress the original twice, once in each mode. Check the file sizes before looking at percentages. Here is what we measured.',
   'Original · 411.76 kB|Balanced · 74.91 kB|Stronger · 30.75 kB',
   'Both copies fit. Start with Balanced and zoom in on the installation rate. Can you still read R$ 48.85? With a 50 kB limit only the smaller one fit in our test. Browser results vary. Keep the original for searching, following links or filling in fields.')),
 'comprimirimagem': (
  ('Foto de um orçamento com limite de 150 kB',
   'Escolha a imagem de teste e selecione Personalizado. Digite 150 em kB. Quem vai receber precisa enxergar o valor unitário e os centavos de cada linha.',
   'Original · 349,79 kB|Cópia do teste · 115,38 kB',
   'Abra a cópia e confira a retirada de resíduos, R$ 115,90. Um borrão no último algarismo pode passar despercebido quando a folha cabe inteira na tela. Se faltar nitidez, recorte só as bordas vazias no original antes de comprimir. O tamanho pode variar entre aparelhos.'),
  ('A quote photo with a 150 kB limit',
   'Select the sample image. Choose Custom and enter 150 in the kB field. The recipient needs to read each price down to the last cent.',
   'Original · 328.08 kB|Our test copy · 108.18 kB',
   'Open the copy and check the waste removal fee of R$ 115.90. When the page fits on screen, the last digit can look sharp until you zoom in. If it is hard to read, crop empty margins from the original before compressing it. The size can vary between devices.')),
 'pdfword': (
  ('Dois orçamentos iguais, um só dá para editar',
   'Os dois PDFs mostram a proposta 018. Tente selecionar a palavra “Entrega” com o mouse ou o dedo antes de converter. Em qual deles você consegue copiar só essa palavra?',
   'Folha A · texto selecionável para o Word|Digitalização · uma imagem da folha inteira',
   'Na conversão da folha A, localize o valor de R$ 126,40 e confira se ainda está ligado à entrega. O texto pode mudar de posição. Para a digitalização, use Imagem para texto com a foto da proposta e confira os números antes de montar o documento.'),
  ('Two quotes look alike. Only one has editable text',
   'Both PDFs show quote 018. Try selecting the word “Delivery” with your mouse or finger. Which file lets you copy that word on its own?',
   'Sheet A · selectable text for Word|Scan · an image of the whole page',
   'After converting sheet A, find R$ 126.40 and check it still sits next to delivery. Text can move during conversion. For the scan, use Image to Text with the quote photo, then verify the figures before preparing your document.')),
 'pdfjpg': (
  ('O cliente pediu só o desenho da sala',
   'Baixe a proposta e o croqui. Em Juntar PDF, coloque a proposta primeiro e o croqui depois. Traga o PDF de duas páginas de volta para cá.',
   'Página 1 · preços e serviços|Página 2 · desenho que o cliente pediu',
   'Escolha uma página, digite 2 e gere o JPG. Abra a imagem e procure “12 m²”. Se aparecer o total da proposta, confira a ordem no PDF original. Para este envio, anexe somente a imagem que acabou de conferir.'),
  ('The client asked for just the drawing',
   'Download the quote and sketch. In Merge PDF, put the quote first and the sketch second. Bring the resulting two-page PDF back here.',
   'Page 1 · prices and services|Page 2 · the requested drawing',
   'Choose one page, enter 2 and create the JPG. Look for “12 m²” in the image. If you see prices instead, check the order of the original PDF. Attach only the image you verified.')),
 'jpgpdf': (
  ('A foto inteira cabe numa folha?',
   'Uma foto de orçamento em pé e um croqui deitado precisam ir juntos. Teste com a foto abaixo e outra imagem sua, na horizontal. Deixe a proposta em primeiro lugar.',
   'Primeira página · proposta na vertical|Segunda página · imagem na horizontal',
   'O conversor escolhe a orientação de cada folha. Abra a prévia e compare as duas. Se a foto tiver muita mesa ao redor do papel, o texto vai ocupar uma parte menor da página. Corte a mesa na foto original, preserve as quatro bordas da folha e gere o arquivo de novo.'),
  ('Will the whole photo fit on a page?',
   'You have a portrait photo of a quote and a landscape drawing. Try the sample photo and a landscape image of your own. Keep the quote first.',
   'First page · portrait quote|Second page · landscape image',
   'The converter chooses a page orientation for each image. Compare both pages in Preview. If the table around the sheet takes up half your photo, the text will look small. Crop the table out while keeping all four edges of the sheet and try again.')),
 'converter': (
  ('A extensão é PDF. O que dá para aproveitar?',
   'Abra as duas versões do mesmo orçamento. Uma saiu do computador, a outra guarda uma imagem da folha. O caminho depende da parte que você precisa reaproveitar.',
   'Editar o descritivo · use o PDF com texto no Word|Conferir o preço na foto · extraia o texto e revise os centavos|Enviar a página inteira · mantenha o PDF se ele já atende ao pedido',
   'Faça o teste procurando “Assentamento” na folha A e na digitalização. Se a busca só funcionar na primeira, a segunda precisa de reconhecimento de texto. Compare sempre o total com a proposta de R$ 1.800,50 antes de repassar o resultado.'),
  ('Both files end in PDF. What can you reuse?',
   'Open both versions of this quote. One came from an editable document. The other contains a picture of the sheet. The task determines which file to use.',
   'Edit the description · convert the text PDF to Word|Check figures in a photo · recognise text and verify every digit|Send a complete page · keep the PDF if it already meets the request',
   'Search both files for “Installation”. If only the first file finds the word, the second needs text recognition. Compare the result with the original total of R$ 1,800.50 before passing it on.')),
 'viagem':(
  ('Ida e volta. E o pedágio?', 'São 120 km de ida. O carro faz 12 km/L e o litro custa R$ 6,10. Você já somou R$ 18 de pedágio nos dois sentidos. Marque ida e volta e informe o pedágio total uma vez.',
   '240 km ÷ 12 km/L = 20 litros|20 × R$ 6,10 + R$ 18 = R$ 140|Quatro pessoas · R$ 35 por pessoa',
   'Se a conta der R$ 262, olhe a distância digitada. Quem já informou 240 km e marcou a volta acabou calculando 480 km. Para voltar por outro caminho, faça duas contas, cada uma só de ida.'),
  ('A return trip with tolls','It is 120 km each way. Choose km/L, enter 12 km/L and a price of 6.10 per litre. Tolls add up to 18 for both directions combined. Select round trip and enter the total toll once.',
   '240 km ÷ 12 km/L = 20 litres|20 × 6.10 + 18 = 140|Four travellers · 35 each',
   'If you get 262, check the distance. Entering 240 km and selecting a return trip gives 480 km. For a different route home, calculate each leg as a separate one-way trip.')),
 'precos':(
  ('O refil com desconto ganhou?','O frasco de 500 mL custa R$ 12. O pacote com três refis de 200 mL sai por R$ 15, com 10% de desconto no pacote. No segundo produto, informe o preço do conjunto e três unidades.',
   'Frasco · R$ 12 ÷ 0,5 L = R$ 24 por litro|Refis · R$ 13,50 ÷ 0,6 L = R$ 22,50 por litro',
   'Os refis custam menos por litro, embora você pague R$ 1,50 a mais no caixa. Se já digitou 600 mL, escolha uma unidade. Multiplicar os 600 mL por três faria o desconto parecer bem maior.'),
  ('Is the refill pack a better deal?','A 500 mL bottle costs $12. Three 200 mL refills cost $15 together, with 10% off the pack. Enter the pack price and a quantity of three for the second product.',
   'Bottle · $12 ÷ 0.5 L = $24 per litre|Refills · $13.50 ÷ 0.6 L = $22.50 per litre',
   'The refills cost less per litre even though you spend $1.50 more at checkout. If you entered 600 mL, set the quantity to one. Multiplying that volume by three would exaggerate the savings.')),
 'energia':(
  ('Cinco minutos fazem diferença?','Considere um aparelho que mantém 3.000 W enquanto funciona. Compare 15 minutos por dia com 10 minutos por dia, durante 30 dias. Para testar, use R$ 0,90 por kWh.',
   '15 min por dia · 3 × 0,25 × 30 = 22,5 kWh|10 min por dia · 3 × ⅙ × 30 = 15 kWh|Diferença no consumo · R$ 6,75',
   'O primeiro número virou 3 porque mil watts correspondem a um quilowatt. Digite os dez minutos no campo de minutos. Se o aparelho alterna potência, a leitura de consumo medido representa melhor o uso.'),
  ('Do five minutes matter?','An appliance draws a steady 3,000 W. Compare 15 and 10 minutes of use per day for 30 days at $0.90 per kWh.',
   '15 minutes daily · 3 × 0.25 × 30 = 22.5 kWh|10 minutes daily · 3 × ⅙ × 30 = 15 kWh|Difference in energy charges · $6.75',
   'The 3 comes from converting watts to kilowatts. Enter ten minutes in the minutes field. If the appliance varies its power, measured consumption will better reflect actual use.')),
 'conta':(
  ('Duas pessoas jantaram. A terceira só beliscou.','A conta de R$ 90 recebeu 10% de serviço. O grupo combinou que duas pessoas pagam uma parte inteira cada uma e a terceira, meia parte. Ative a divisão por pesos e use 2, 2 e 1.',
   'Total com serviço · R$ 99|Cinco cotas de R$ 19,80|Duas pessoas pagam R$ 39,60 cada e a terceira, R$ 19,80',
   'As três parcelas fecham em R$ 99. Se o serviço já veio dentro dos R$ 90, deixe a gorjeta zerada. Trocar os pesos por 4, 4 e 2 preserva a mesma proporção.'),
  ('Two full meals and a small bite','A $90 meal has a 10% tip. Two people agree to pay one full share each. The third pays half a share. Select weighted splitting and enter 2, 2 and 1.',
   'Bill with tip · $99|Five shares of $19.80|Two people pay $39.60 each and one pays $19.80',
   'The three payments add up to $99. If the original amount includes service, leave the tip at zero. The weights 4, 4 and 2 give the same split.')),
 'idade':(
  ('Quantos anos você tinha no dia da foto?','A foto de família foi tirada em 14 de maio de 2024. Quem nasceu em 15 de maio de 2000 ainda esperava a festa do dia seguinte. Use a data da foto como referência.',
   '14 de maio · 23 anos completos|15 de maio · 24 anos completos',
   'A subtração dos anos dá 24 nas duas datas. O aniversário é que muda a resposta. Quando duas fotos tiverem só o ano no verso, preserve as duas possibilidades na legenda.'),
  ('How old were you in the photograph?','A family photo was taken on 14 May 2024. Someone born on 15 May 2000 was still waiting for their birthday. Set the photo date as the reference date.',
   '14 May · 23 full years|15 May · 24 full years',
   'Subtracting the years gives 24 in both cases. The birthday changes the answer. If you only know the year of the photograph, keep both possibilities in the caption.')),
 'datas':(
  ('Três noites ou quatro datas?','Você chega numa sexta, dia 6 de março de 2026, e sai na segunda, dia 9. Faça a contagem uma vez sem incluir a sexta e outra incluindo o dia inicial.',
   'Da chegada à saída · 3 noites|Datas no calendário · 6, 7, 8 e 9 de março',
   'A primeira conta ajuda a conferir as diárias. A segunda ajuda a separar uma roupa para cada dia. Se a dúvida for o expediente de uma empresa, confirme feriados e horários de atendimento.'),
  ('Three nights or four dates?','Arrive on Friday 6 March 2026 and leave on Monday 9 March. Count once excluding the first date and again including it.',
   'Overnight stays · 3|Dates on the calendar · 6, 7, 8 and 9 March',
   'Use the first count for nights at the hotel and the second to pack an outfit per day. For business opening times check local holidays and the actual schedule.')),
 'qr':(
  ('O cardápio abriu para quem?','O dono do restaurante testa o código no próprio celular. O cardápio aparece porque ele já está conectado à conta que guarda o arquivo. Na mesa, o cliente recebe um pedido de acesso.',
   'Teste 1 · leia o código com outro aparelho|Teste 2 · abra o endereço sem entrar na sua conta',
   'Use o endereço de leitura pública do cardápio que pretende divulgar. Faça uma impressão no tamanho final e escaneie na iluminação da mesa. Se o endereço mudar, gere e teste outro código antes de imprimir o lote.'),
  ('Who can open the menu?','The owner scans the code on a phone already signed in to the account holding the menu. A guest at the table gets a request to sign in.',
   'Test 1 · scan on another phone|Test 2 · open the link while signed out',
   'Use a public viewing link for the menu intended for guests. Print a copy at its final size and scan it under the lighting at a table. If the address changes, test a new code before printing the batch.')),
 'porcentagem':(
  ('Aumentou 20% e depois baixou 20%. Voltou?','A peça custava R$ 80. Calcule o aumento de 20%. Em seguida, na opção de desconto, use o preço novo como ponto de partida.',
   'R$ 80 + R$ 16 = R$ 96|R$ 96 − R$ 19,20 = R$ 76,80',
   'O desconto foi calculado sobre R$ 96. A diferença de R$ 3,20 equivale a 4% do preço inicial. Se quiser conferir, escolha a variação entre dois valores e compare 80 com 76,80.'),
  ('Up 20% and down 20%. Back to the start?','An item costs $80. Calculate a 20% increase. Then use the new price as the starting point for a 20% discount.',
   '$80 + $16 = $96|$96 − $19.20 = $76.80',
   'The discount applied to $96. The $3.20 difference is 4% of the original price. Select percentage change and compare 80 with 76.80 to check.')),
 'palavras':(
  ('O espaço também entrou na conta?','Digite “A obra acabou.” sem as aspas. Depois, troque por “Obra pronta.” e compare os totais. O ponto final continua ali nas duas versões.',
   'A obra acabou. · 3 palavras e 14 caracteres com espaços|Obra pronta. · 2 palavras e 12 caracteres com espaços',
   'No primeiro caso, tirar os dois espaços deixa 12 caracteres, contando o ponto. Se um formulário reclamar de excesso mesmo assim, verifique se veio uma linha em branco na hora de colar.'),
  ('Did the spaces count?','Type “Work is done.” without the quotation marks. Then replace it with “Work done.” and compare. Both versions have a final full stop.',
   'Work is done. · 3 words and 13 characters with spaces|Work done. · 2 words and 10 characters with spaces',
   'Remove the two spaces from the first example and 11 characters remain, including the full stop. If a form still says your text is too long, look for an extra blank line after pasting.')),
 'calculadora':(
  ('O frete entra uma vez ou seis?','Seis caixas custam R$ 35 cada. O entregador cobra R$ 18 pela viagem. Compare as expressões e depois explique o que os parênteses fizeram.',
   '6 × 35 + 18 = 228|6 × (35 + 18) = 318',
   'A segunda expressão cobrou o frete seis vezes. Para dividir a entrega entre as caixas, faça (6 × 35 + 18) ÷ 6. O custo por caixa entregue ficou em R$ 38.'),
  ('Do you pay for delivery once or six times?','Six boxes cost $35 each. A single delivery costs $18. Compare both expressions and explain what the brackets changed.',
   '6 × 35 + 18 = 228|6 × (35 + 18) = 318',
   'The second expression charged for delivery six times. For a delivered price per box, enter (6 × 35 + 18) ÷ 6. Each box costs $38 including delivery.')),
 'unidades':(
  ('Por que 60 cm viraram só 0,36 m²?','Uma placa quadrada tem 60 cm de lado. Converta primeiro o comprimento para metros e depois multiplique os lados. Repita a verificação na opção de área.',
   '0,60 m × 0,60 m = 0,36 m²|60 cm × 60 cm = 3.600 cm²|3.600 cm² ÷ 10.000 = 0,36 m²',
   'Cada lado de um metro contém cem centímetros. Por isso há cem fileiras de cem quadradinhos de 1 cm² em 1 m². Quatro placas inteiras somam 1,44 m² antes dos cortes.'),
  ('Why does a 60 cm tile cover only 0.36 m²?','A square tile measures 60 cm along each edge. Convert one length to metres and multiply both sides. Check again using the area setting.',
   '0.60 m × 0.60 m = 0.36 m²|60 cm × 60 cm = 3,600 cm²|3,600 cm² ÷ 10,000 = 0.36 m²',
   'Each metre contains 100 centimetres. A square metre holds 100 rows of 100 square centimetres. Four full tiles cover 1.44 m² before cuts.')),
 'relogio':(
  ('Vai dar tempo de ensaiar mais uma vez?','Você tem sete minutos para apresentar um projeto. No primeiro ensaio, use o cronômetro e anote o tempo ao terminar a introdução, o exemplo e a conclusão.',
   'Introdução · 1 min e 20 s|Exemplo · 4 min e 50 s|Conclusão · 1 min e 10 s',
   'Somando os trechos, são 7 min e 20 s. Corte trinta segundos do exemplo e ensaie com o temporizador de sete minutos. Você ganhou dez segundos para respirar. Mantenha a aba aberta e teste o som antes de contar com o aviso.'),
  ('Can you fit in another rehearsal?','Your talk has a seven-minute slot. Use the stopwatch to time the introduction, example and closing remarks separately.',
   'Introduction · 1 min 20 s|Example · 4 min 50 s|Closing remarks · 1 min 10 s',
   'The talk runs to 7 min 20 s. Trim thirty seconds from the example and try a seven-minute countdown. That leaves ten seconds to breathe. Keep the tab open and check the sound before relying on an alert.')),
 'midia':(
  ('Quanto ocupa uma entrevista de dez minutos?','Use uma gravação sua e escolha Só áudio. Para estimar o tamanho, multiplique a taxa em quilobits pelos 600 segundos e divida por oito para obter quilobytes.',
   '96 kbps · cerca de 7,2 MB|192 kbps · cerca de 14,4 MB',
   'A estimativa usa taxas constantes e unidades decimais. O arquivo final pode variar. Escute uma resposta falada mais baixo e confira se entendeu as palavras. Aumentar a taxa de uma gravação ruim não recupera o que o microfone deixou escapar.'),
  ('How much space does a ten-minute interview need?','Choose Audio only for a recording you made. Multiply the rate in kilobits per second by 600 seconds, then divide by eight to get kilobytes.',
   '96 kbps · about 7.2 MB|192 kbps · about 14.4 MB',
   'This estimate uses constant rates and decimal units. The actual size may vary. Listen to a quiet answer and check that you can make out the words. Raising the rate cannot restore words the microphone missed.')),
 'foto':(
  ('O anúncio pede 1.200 pixels de largura','Sua foto mede 3.600 × 2.400 pixels. Preserve a proporção ao reduzir a largura para 1.200. Veja o que aconteceu com a quantidade de pontos da imagem.',
   'Original · 3.600 × 2.400 = 8.640.000 pixels|Cópia · 1.200 × 800 = 960.000 pixels',
   'Cada lado ficou com um terço da medida e a imagem passou a ter um nono dos pixels. O arquivo pode encolher em outra proporção. Se o anúncio também limitar o peso em kB, confira o tamanho depois de salvar.'),
  ('The listing requires a width of 1,200 pixels','Your photo measures 3,600 × 2,400 pixels. Keep its proportions and reduce its width to 1,200. Compare the pixel counts.',
   'Original · 3,600 × 2,400 = 8,640,000 pixels|Copy · 1,200 × 800 = 960,000 pixels',
   'Each side is one third as long, leaving one ninth as many pixels. File size can change by a different factor. If the listing also has a kB limit, check the saved file.')),
 'sorteio':(
  ('As duas Anas entraram no sorteio?','Imagine uma turma com Ana, Bia e outra Ana. Digite os três nomes em linhas separadas e peça três resultados sem repetição. Se as duas Anas aparecerem com o mesmo nome na lista, o sorteador pode tratar as entradas como uma só.',
   'Primeiro teste · Ana, Bia, Ana|Segundo teste · Ana 01, Bia, Ana 02',
   'Combine os identificadores antes do sorteio e repita o teste. Agora há três entradas distintas. Use números de inscrição quando preferir preservar os nomes das pessoas.'),
  ('Are both Alexes in the draw?','Your group includes Alex, Sam and another Alex. Enter the three names on separate lines and ask for three results without repeats. Identical names can count as a single entry.',
   'First test · Alex, Sam, Alex|Second test · Alex 01, Sam, Alex 02',
   'Agree on labels before the draw and try again. You now have three distinct entries. Use registration numbers if you want to keep names private.')),
 'fundo':(
  ('A alça da caneca sumiu?','Fotografe uma caneca clara em frente a uma parede clara. Depois repita com um fundo de outra cor. Passe as duas imagens pelo recorte e amplie o contorno da alça.',
   'Por fora · procure uma borda da cor da parede|Por dentro · veja se o vão da alça ficou transparente',
   'Uma borda limpa por fora pode esconder um pedaço de parede preso no vão. Compare o resultado sobre fundos claro e escuro. Para manter a transparência, guarde a versão em PNG.'),
  ('Did the handle of your mug disappear?','Photograph a pale mug against a pale wall, then again against a different colour. Remove both backgrounds and zoom in on the handle.',
   'Outside · look for a fringe the colour of the wall|Inside · check whether the opening is transparent',
   'A smooth outside edge can hide a patch of wall behind the handle. Check both results against light and dark backgrounds. Keep the PNG version to retain transparency.')),
 'editar':(
  ('A anotação cobriu os centavos?','Abra a proposta fictícia e escreva “Conferir entrega” abaixo da tabela. Antes de salvar, veja como a frase fica com a página inteira na tela.',
   'Na tela · veja se a frase cabe entre os blocos|No arquivo salvo · procure R$ 126,40 e R$ 1.800,50',
   'Se o preço ficou escondido, volte ao original e reposicione a anotação em uma margem livre. Mantenha uma cópia limpa. Desenhar um retângulo sobre informação pessoal pode deixar o texto por baixo recuperável.'),
  ('Does your note cover the cents?','Open the practice quote and type “Check delivery” below the table. Before saving, see how it looks with the whole sheet in view.',
   'On screen · check the space between sections|Saved copy · look for R$ 126.40 and R$ 1,800.50',
   'If a price is hidden, go back to the original and place the note in an empty margin. Keep a clean copy. Drawing over personal information may leave the text underneath recoverable.')),
 'heic':(
  ('A foto abriu no celular, mas o formulário recusou','Confira primeiro quais extensões o formulário aceita. Para testar com uma foto HEIC, gere um JPG e compare a orientação da imagem com a original.',
   'Extensão pedida · JPG ou JPEG|Segundo limite · tamanho em kB ou MB',
   'Se a cópia já abre, mas passa do tamanho, use o compressor de imagem no JPG. Guarde o HEIC original. Trocar só as letras do nome do arquivo deixa o conteúdo como estava.'),
  ('Your phone opens the photo but the form rejects it','First check which file types the form accepts. Make a JPG from a HEIC photo, then check whether the picture is still the right way up.',
   'Required format · JPG or JPEG|Second limit · file size in kB or MB',
   'If the copy opens but is too large, use the image compressor on the JPG. Keep the original HEIC. Changing the letters in a filename leaves the underlying format untouched.')),
 'organizar':(
  ('A capa ficou no fim da digitalização','Você recebeu um PDF com quatro folhas. A primeira é a apresentação, a segunda e a terceira são anexos e a quarta é a capa. Selecione a miniatura 4 e mova para a posição 1.',
   'Antes · 1, 2, 3, 4|Depois · 4, 1, 2, 3',
   'O número na miniatura identifica a folha de origem. A posição dela na fila mostra em que lugar vai sair. Abra a cópia e confira a capa e o último anexo antes de enviar.'),
  ('The cover ended up at the back of the scan','In a four-page file the introduction comes first, two attachments follow and the cover comes last. Select thumbnail 4 and move it to position 1.',
   'Before · 1, 2, 3, 4|After · 4, 1, 2, 3',
   'The thumbnail number identifies the source page. Its place in the row shows the new position. Check the cover and the final attachment in the saved copy before sending it.')),
 'editor':(
  ('A placa da loja cabe na foto de perfil?','Use uma foto horizontal que mostre a fachada inteira. No recorte quadrado, centralize a entrada. Repare no que aconteceu com a primeira e a última letra da placa.',
   'Foto de perfil · preserve o nome no centro|Imagem vertical · procure espaço acima e abaixo dele',
   'Alguns perfis exibem a foto dentro de um círculo. Deixe uma folga nos quatro cantos e visualize a imagem pequena. Se as letras ficarem apertadas, experimente usar só o símbolo da loja.'),
  ('Will the shop sign fit the profile picture?','Start with a landscape shot of the storefront. Choose a square crop and centre the entrance. Check the first and last letters of the shop name.',
   'Profile image · keep the name near the centre|Portrait image · check the space above and below it',
   'Some profiles display the photo in a circle. Leave space around all four corners and check a small preview. If the name looks cramped, try the shop symbol on its own.')),
 'ocr':(
  ('O computador leu o preço ou o código?','Abra a foto da proposta de teste e escolha português. Quando o texto sair, procure a linha de entrega e compare a sequência dos números com a imagem.',
   'Proposta · 018, com zero à esquerda|Entrega · R$ 126,40|Valor total · R$ 1.800,50',
   'Um zero pode virar a letra O. Uma vírgula pode sumir sem atrapalhar a leitura do restante da frase. Confira a coluna e a linha juntas. Se a tabela sair embaralhada, recorte uma linha no original e leia só aquele trecho.'),
  ('Did it read the price or the reference?','Open the practice photo and choose English. Find the delivery line in the extracted text and compare the digits against the image.',
   'Quote · 018, with a leading zero|Delivery · R$ 126.40|Total · R$ 1,800.50',
   'A zero can become the letter O. A decimal point can disappear while the rest of a sentence looks fine. Check each row and column together. If the table gets mixed up, crop a single row from the original and try that line alone.')),
 'bingo':(
  ('O número saiu. Em qual coluna eu procuro?','Faça uma rodada de teste com números de 1 a 50. Marque Organizar por coluna e abra a prévia. As cinco letras passam a dividir o intervalo em grupos de dez.',
   'B · 1 a 10     I · 11 a 20     N · 21 a 30|G · 31 a 40     O · 41 a 50',
   'Procure o 37 na coluna G. Se ele não aparecer ali, a cartela pode simplesmente não ter o 37. Se estiver em outra letra, confira se as cartelas foram geradas com a opção marcada antes de imprimir o lote.'),
  ('Which column should you check?','Try a round using numbers 1 to 50. Turn on the column grouping option and preview the cards. The five letters now cover ten numbers each.',
   'B · 1–10     I · 11–20     N · 21–30|G · 31–40     O · 41–50',
   'Look for 37 under G. A card may have no 37 at all. If you see it under a different letter, check that column grouping was enabled when you generated the cards before printing the batch.')),
 'afinador':(
  ('O visor mostrou Mi. Qual das duas cordas tocou?','No violão de seis cordas em afinação padrão, toque a sexta corda sozinha. Abafe o som e toque a primeira. As duas têm o mesmo nome e alturas diferentes.',
   'Sexta corda · Mi grave, E2|Primeira corda · Mi agudo, E4',
   'Compare com a referência da corda escolhida. Se o visor alternar sem parar, deixe as outras cordas quietas e toque de novo. Quando a indicação parecer distante do que você ouve, confira a corda e a afinação selecionadas antes de mexer na tarraxa.'),
  ('The display says E. Which string did you play?','On a six-string guitar in standard tuning, play the sixth string on its own. Mute it and play the first. They share a letter name but have different pitches.',
   'Sixth string · low E, E2|First string · high E, E4',
   'Compare the sound with the reference for the selected string. If the reading keeps jumping, mute the other strings and play again. Check the chosen string and tuning before turning a peg if the reading differs greatly from what you hear.')),
}

FILES={
 'cv-a.docx':('Currículo A','Résumé A'), 'cv-b.docx':('Currículo B','Résumé B'),
 'a.pdf':('Proposta A','Quote A'), 'b.pdf':('Croqui B','Sketch B'),
 'scan.pdf':('Digitalização','Scanned quote'), 'foto.jpg':('Foto da proposta','Quote image')
}
SAMPLES={
 'wordpdf':['cv-a.docx','cv-b.docx'], 'juntarpdf':['a.pdf','b.pdf'], 'comprimirpdf':['scan.pdf'],
 'pdfword':['a.pdf','scan.pdf','foto.jpg'], 'converter':['a.pdf','scan.pdf'],
 'jpgpdf':['foto.jpg'], 'pdfjpg':['a.pdf','b.pdf'], 'comprimirimagem':['foto.jpg'],
 'ocr':['foto.jpg'], 'editar':['a.pdf']
}
NEXT={
 'juntarpdf':'organizar','pdfword':'ocr','pdfjpg':'juntarpdf','heic':'comprimirimagem',
 'foto':'comprimirimagem','fundo':'editor','converter':'ocr','organizar':'juntarpdf',
 'comprimirimagem':'editor','ocr':'editor','precos':'porcentagem','viagem':'conta',
 'editar':'juntarpdf','jpgpdf':'editor','wordpdf':'juntarpdf','comprimirpdf':'organizar'
}

def render(key,t,url,catalog):
    lang=t('pt-BR','en')
    title,question,checks,answer=t(*CASES[key])
    rows=''.join('<li>'+escape(s)+'</li>' for s in checks.split('|'))
    action=''
    if key in SAMPLES:
        links=[]
        for name in SAMPLES[key]:
            route='/util/exemplos/'+t('pt','en')+'-'+name
            title_file=escape(t(*FILES[name]))
            ext=name.split('.')[-1].upper()
            links.append(f'<a download href="{route}">{title_file} · {ext} <span aria-hidden="true">↓</span></a>')
        action=('<p class="practice-files">'+t('Baixe os arquivos fictícios para testar','Download the practice files')+'</p>'
                +'<div class="practice-downloads">'+''.join(links)+'</div>')
    measured=key in {'comprimirpdf','comprimirimagem'}
    method=('<p class="practice-method">'+t('Teste no Chromium com o arquivo acima, em 27/12/2026. Um kB equivale a 1.000 bytes.','Tested in Chromium on 27 December 2026 using the file above. One kB is 1,000 bytes.')+'</p>') if measured else ''
    other=NEXT.get(key)
    more=f'<a href="{url(other)}">{escape(catalog[other][lang]["title"])} <span aria-hidden="true">→</span></a>' if other else ''
    return f'''<section id="exemplo-pratico" class="practice" aria-labelledby="practice-heading">
      <p class="practice-kicker">{t('Na prática','Worked example')}</p>
      <h2 id="practice-heading">{escape(title)}</h2>
      <p>{escape(question)}</p>{action}<ul>{rows}</ul>{method}<p>{escape(answer)}</p>
      <div class="practice-next"><a href="#work">{t('Voltar à ferramenta','Back to the tool')} ↑</a>{more}</div>
    </section>'''
