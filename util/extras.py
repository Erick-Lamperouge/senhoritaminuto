"""Local tools without currency settings. No entered values in URLs."""
def extra_tools(t, field, pair, select, check):
    def date(key, label):
        return f'''<div class="field"><label for="{key}">{label}</label>
        <div class="inputbox"><input id="{key}" type="date" min="0001-01-01" max="9999-12-31" required aria-describedby="{key}-err"></div>
        <small class="err" id="{key}-err"></small></div>'''
    def area(label, rows, hint):
        return f'''<div class="field"><label for="text">{label}</label>
        <textarea id="text" rows="{rows}" required autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-describedby="text-err text-hint"></textarea>
        <small class="err" id="text-err"></small><small class="hint" id="text-hint">{hint}</small></div>'''
    yield 'idade', pair(date('birth',t('Data de nascimento','Date of birth')), date('asof',t('Idade em que dia?','Age on which date?'))), t(
        ['Como calcular a idade em outra data?', 'Informe o dia do nascimento e escolha uma data de referência. Para saber sua idade de hoje, deixe a segunda data como está. A calculadora conta os anos completos, depois os meses e os dias restantes.',
         'Se você nasceu em 29 de fevereiro, usamos 28 de fevereiro nos anos sem esse dia. Para meses mais curtos, a conta considera o último dia do mês.'],
        ['How old was I on a particular date?', 'Enter your date of birth and pick a reference date. Keep the second field set to today for your current age. We count whole years, then whole months and the remaining days.',
         'A February 29 birthday falls on February 28 in this calculation in non-leap years. In shorter months we use the last available day.'])
    mode=select('operation',t('O que você quer fazer?','What would you like to do?'),{
        'between':t('Contar dias entre duas datas','Count days between two dates'),
        'add':t('Somar dias a uma data','Add days to a date'),'subtract':t('Subtrair dias de uma data','Subtract days from a date')})
    end=date('until',t('Data final','End date'))
    offset=field('offset',t('Quantidade de dias','Number of days'),'30',integer=True)
    dates=pair(date('begin',t('Data inicial','Start date')),f'<div id="end-field">{end}</div><div id="offset-field" hidden>{offset}</div>')
    inclusive=check('inclusive',t('Contar também o dia inicial','Count the start date too'))
    yield 'datas', mode+dates+f'<div id="inclusive-field">{inclusive}</div>',t(
        ['Como contar os dias?', 'De segunda até sexta passam quatro dias. Marque a opção de incluir o dia inicial para contar cinco. O resultado também mostra quantos desses dias caem de segunda a sexta, sem descontar feriados.',
         'Para descobrir uma data futura ou passada, troque a operação e informe a quantidade de dias corridos. A conta considera fins de semana e anos bissextos.'],
        ['How are days counted?', 'Monday to Friday spans four days. Include the start date to count five. We also show the number of weekdays, Monday through Friday, without excluding holidays.',
         'To find a future or past date, select the operation and enter a number of calendar days. The calculation includes weekends and leap days.'])
    mode=select('kind',t('O que vai no código?','What goes in your code?'),{'url':t('Link de um site','Website link'),'text':t('Texto','Plain text')})
    source=area(t('Link do site','Website link'),3,t('Cole o endereço completo, como https://senhoritaminuto.com.br/','Paste the full address, such as https://senhoritaminuto.com.br/'))
    yield 'qr',mode+source,t(
        ['O QR Code vence?', 'O código é estático. A imagem guarda o texto ou o endereço que você escolheu. Não depende de assinatura. Se o site sair do ar ou o endereço mudar, será preciso atualizar o destino ou criar outro código.',
         'Baixe a imagem e teste com a câmera antes de imprimir. Deixe a borda branca. Qualquer pessoa que vir o código poderá ler o conteúdo. Evite informações pessoais.'],
        ['Does this QR code expire?', 'This is a static code. The image stores your text or link directly and needs no subscription. If a website moves or goes offline, you may need to update the destination or create a new code.',
         'Download the image and scan it with a camera before printing. Keep the white border. Anyone who sees the code can read the content, so avoid personal details.'])
    mode=select('operation',t('Que conta você quer fazer?','What do you want to calculate?'),{
        'discount':t('Preço com desconto','Price after discount'),'part':t('Porcentagem de um valor','Percentage of a number'),
        'increase':t('Valor com aumento','Value after an increase'),'share':t('Quanto uma parte representa do total','One number as a percentage of another'),
        'change':t('Variação entre dois valores','Percentage change between two values')})
    yield 'porcentagem',mode+pair(field('base',t('Preço original','Original price'),'150'),field('factor',t('Desconto','Discount'),'20','%')),t(
        ['Como calcular uma porcentagem?', 'Para achar 20% de 150, multiplique 150 por 20 e divida por 100. O resultado é 30. Com 20% de desconto, você paga 120. Com 20% de aumento, o total fica em 180.',
         'Para medir a variação de um valor, divida a diferença pelo valor inicial e multiplique por 100. Uma queda de 100 para 80 equivale a 20%. Para voltar de 80 a 100, o aumento é de 25%.'],
        ['How do I calculate a percentage?', 'To find 20% of 150, multiply 150 by 20 and divide by 100. The result is 30. With 20% off, you pay 120. A 20% increase gives you 180.',
         'To measure percentage change, divide the difference by the starting value and multiply by 100. Going from 100 to 80 is a 20% drop. Returning to 100 from 80 takes a 25% increase.'])
    words=area(t('Escreva ou cole seu texto','Type or paste your text'),6,t('A contagem muda enquanto você escreve.','The totals update as you type.'))
    goal=pair(field('limit',t('Limite opcional','Optional limit'),'500',integer=True,req=False),
              select('metric',t('Contar por','Count by'),{'words':t('Palavras','Words'),'chars':t('Caracteres','Characters'),'compact':t('Caracteres sem espaços','Characters without spaces')}))
    yield 'palavras',words+'<div id="counts" role="status" aria-atomic="true"></div>'+goal,t(
        ['Como conferir o limite de um texto?', 'Cole o texto, informe o limite e escolha palavras ou caracteres. Você vê quanto ainda cabe ou quanto precisa cortar. A contagem com espaços inclui quebras de linha. A opção sem espaços também ignora tabulações e quebras.',
         'A ferramenta conta blocos separados por linhas em branco como parágrafos. Símbolos, palavras com hífen e emojis podem ter contagens diferentes em outros editores.'],
        ['How can I check a text limit?', 'Paste your writing, enter a limit and choose words or characters. See how much room is left or how much to cut. Characters include line breaks. The count without spaces also excludes line breaks and tabs.',
         'Blank lines separate paragraphs. Symbols, hyphenated words and emoji may count differently in other editors.'])
