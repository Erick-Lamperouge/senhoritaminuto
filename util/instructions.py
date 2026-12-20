"""Select copy at build time. Only the active tool's instructions reach the browser."""
from html import escape

# A pair of localised strings for each help step, then a page-specific privacy note.
PAGES = {
    'converter': (
        ('Abra um arquivo ou toque em “Mais formatos” para escolher a conversão primeiro. Para converter Word em PDF, use um DOCX. Para Excel, use XLSX ou CSV. Para juntar fotos ou PDFs, selecione vários arquivos do mesmo tipo.',
         'Open a file or use “More formats” to choose a conversion first. Use DOCX for Word to PDF and XLSX or CSV for spreadsheets. To combine photos or PDFs, select multiple files of the same kind.'),
        ('Escolha o que quer gerar. Para salvar uma página de PDF como imagem, selecione “Converter página em PNG”, indique o número da página e toque em “Converter para PNG”. Depois, toque em “Baixar PNG”.',
         'Choose what to create. To save one PDF page as an image, select “Convert page to PNG”, enter the page number and tap “Convert to PNG”. Then tap “Download PNG”.'),
        ('A conversão é feita no seu aparelho. O site não recebe nem o arquivo nem o nome dele. “Limpar” remove a seleção e o resultado da página. O original e as cópias que você baixou ficam no aparelho.',
         'Your browser converts files on this device. The converter does not upload file contents or names. Clear removes the selection and result from this page. Your original and downloaded copies stay on your device.')),
    'viagem': (
        ('Informe a distância de ida ou abra “Escolher origem e destino”. Confira a unidade de distância e marque a volta se precisar.',
         'Enter the one-way distance or choose a start and destination. Check your distance unit and include the return trip if needed.'),
        ('Preencha o consumo e o preço do combustível. Inclua pedágios ou passageiros se quiser e toque em “Calcular viagem”.',
         'Enter fuel economy and fuel price. Add tolls or passengers if needed, then select “Plan trip”.'),
        ('O cálculo é local. As sugestões usam listas de cidades do site. A estimativa pode baixar um grupo de rotas brasileiras. Se você abrir o Google Maps, o Google receberá a origem e o destino.',
         'Costs are calculated locally. Suggestions use city lists from this site. A distance estimate may download a group of Brazilian routes. Opening Google Maps shares the start and destination with Google.')),
    'precos': (
        ('Informe o preço total e a quantidade de cada embalagem. Compare medidas compatíveis, como gramas e quilos.',
         'Enter the full price and quantity of each pack. Use compatible units, such as grams and kilograms.'),
        ('Se houver promoção, abra “Kits e descontos”. Toque em “Comparar” para ver qual opção custa menos por unidade.',
         'For a special offer, open “Multipacks and discounts”. Tap “Compare” to see which pack costs less per unit.'),
        ('Preços, quantidades e descontos ficam no navegador durante a comparação. O site não recebe esses valores.',
         'Prices, quantities and discounts stay in your browser for the comparison. The tool does not send these values to the server.')),
    'energia': (
        ('Escolha a informação disponível na etiqueta do aparelho. Se já conhece a potência em watts, use esse valor. Volts indicam a tensão.',
         'Choose the information on the appliance label. If you know the power in watts, use that number. Volts indicate voltage.'),
        ('Informe o período de uso e a tarifa por kWh da conta de luz. Toque em “Calcular gasto” para ver o consumo e o custo estimados.',
         'Enter the usage period and the price per kWh from your bill. Tap “Estimate cost” to see estimated use and cost.'),
        ('Os dados do aparelho, o tempo de uso e a tarifa ficam no navegador. A calculadora não envia esses valores ao servidor.',
         'Appliance details, usage time and rates stay in your browser. The calculator does not send them to the server.')),
    'conta': (
        ('Digite o total e quantas pessoas vão pagar. A divisão aparece assim que os dois campos estiverem preenchidos.',
         'Enter the bill total and number of people. The split appears as soon as both fields are filled in.'),
        ('Se o serviço já estiver incluso, deixe a gorjeta em zero. Para dividir de forma desigual, marque “Dividir em partes diferentes” e ajuste as partes de cada pessoa.',
         'If service is already included, leave the tip at zero. For an unequal split, select “Split by shares” and adjust each person’s share.'),
        ('O total, a gorjeta e as partes de cada pessoa são calculados no navegador. O site não recebe esses valores.',
         'Totals, tips and shares are calculated in your browser. The tool does not send those values to the server.')),
    'idade': (
        ('Informe o dia em que nasceu e a data em que quer saber a idade.','Enter your birthday and the date you want to check.'),
        ('Toque em “Calcular idade” para ver os anos, meses e dias completos.','Choose “Calculate age” to see whole years, months and days.'),
        ('O site não recebe sua data de nascimento nem guarda um histórico.','The site does not receive your date of birth or keep a history.')),
    'datas': (
        ('Escolha entre contar dias, somar ou subtrair dias.','Choose whether to count, add or subtract days.'),
        ('A conta de segunda a sexta inclui feriados que caem nesses dias.','The weekday count includes holidays that fall on weekdays.'),
        ('A conta acontece neste aparelho. O site não recebe as datas.','Dates are processed on your device and never sent to us.')),
    'porcentagem': (
        ('Escolha a conta desejada e digite os dois valores.','Choose a calculation and enter both numbers.'),
        ('Use o valor antes da mudança como base para calcular uma variação.','For percentage change, start with the original value.'),
        ('Os números ficam no seu aparelho. O site não os recebe.','Your numbers stay on your device and are not sent to us.')),
    'palavras': (
        ('Cole ou escreva o texto e acompanhe o total de palavras e caracteres.','Type or paste your text to count words and characters.'),
        ('Se houver um limite, informe a quantidade e selecione o que deve ser contado.','Enter an optional limit and select what to count.'),
        ('A contagem é feita aqui. A ferramenta não envia seu texto nem guarda cópias. Limpar apaga o texto da página.','Counting runs on this device. We do not receive or store your text. Clear removes it from the page.')),
    'qr': (
        ('Escolha um link ou um texto. Confira o conteúdo e toque em “Gerar QR Code”.','Choose a link or text, check the contents and press “Generate QR code”.'),
        ('Baixe a imagem e teste com a câmera antes de imprimir.','Download the image and scan it with a camera before printing.'),
        ('A imagem é criada no aparelho. Quem ler o código verá o conteúdo. Se a pessoa abrir um link, ela entra no site indicado.','The image is made on your device. Anyone who scans it can read the content. Opening a link takes them to the destination site.')),
    'apoie': (
        ('Escolha uma forma de apoio e copie a chave ou o endereço de recebimento. A contribuição é voluntária.',
         'Choose how to support the project and copy the receiving key or address. Contributions are voluntary.'),
        ('Confira o destinatário no banco ou a rede e o endereço na carteira antes de confirmar. Nunca informe senhas ou chaves privadas.',
         'Check the recipient in your bank app or the network and address in your wallet before confirming. Never enter passwords or private keys.'),
        ('Esta página mostra dados públicos de recebimento. Copiar uma chave não inicia uma transferência. O pagamento é feito no seu banco ou na sua carteira.',
         'This page shows public receiving details. Copying a key does not start a transfer. Payments take place in your bank or wallet app.')),
}


def dialogs(key, translate, calculator):
    """Return inert templates, scoped to the page and its own language."""
    t = translate
    first, second, privacy = PAGES[key]
    help_text = [t(*first), t(*second)]
    if calculator:
        help_text.append(t('Para experimentar, toque em “Usar exemplo”. A moeda identifica os valores, sem fazer câmbio.',
                           'Tap “Try example” to experiment. Currency labels do not convert money.'))
    help_text.append(t('A+ e A− ajustam o tamanho do texto.', 'A+ and A− adjust text size.'))
    if calculator:
        saved = t('O navegador pode lembrar a moeda e o tamanho do texto.',
                  'Your browser may remember the currency and text size.')
    else:
        saved = t('O navegador pode lembrar o tamanho do texto.', 'Your browser may remember the text size.')
    details = [t(*privacy),
               t('“Compartilhar” envia apenas o título e o link público da página. Se o navegador não oferecer o menu de compartilhamento, você pode copiar o link.',
                 'Share sends only the page title and public link. If the browser has no share menu, you can copy the link.'),
               saved + ' ' + t('A hospedagem pode guardar registros técnicos de acesso.', 'The host may keep technical access logs.')]

    def template(name, title, lines):
        content = ''.join(f'<p>{escape(line)}</p>' for line in lines)
        return f'<template id="{name}-content" data-title="{escape(title)}">{content}</template>'

    label = t('Seus dados e arquivos', 'Your data and files') if key == 'converter' else t('Seus dados', 'Your data')
    return template('help', t('Como usar', 'How to use'), help_text) + template('privacy', label, details)
