"""Public, static PT and EN pages. Render after the original portal and blogs."""
from pathlib import Path
import json,re,shutil,sys,os
from html import escape as esc
from roads import index_roads
src=Path(__file__).resolve().parent
root=src.parent
dist=root/'dist'
out=dist/'util'
if out.exists():raise RuntimeError('Build Minuto Útil into a clean dist directory')
shutil.copytree(src/'assets',out)
support=json.loads((root/'.blog-core-source/v2/config/futebolando-support.json').read_text())['methods']
assert {s['id'] for s in support}=={'pix','btc','eth','xrp'}
assert all(s['recipient']=='Erick Lamperouge' and s['confirmedAt'] for s in support)
assert next(s for s in support if s['id']=='xrp')['destinationTag'] is None
ad=json.loads((root/'config/advertising-readiness.json').read_text())
assert ad['mode']=='layout-review-only'
policy=json.loads((root/'blog-engine.lock.json').read_text())['policy']
assert not policy['monetization']
roads=os.environ.get('GITHUB_ACTIONS')=='true' and index_roads(out)
origin='https://senhoritaminuto.com.br'
paths={'home':['','en/'],'viagem':['viagem/','en/trip/'],'converter':['converter/','en/convert/'],'precos':['precos/','en/prices/'],'energia':['energia/','en/energy/'],'conta':['conta/','en/split/'],'apoie':['apoie/','en/support/']}
def url(k,locale=None):return '/util/'+paths[k][en if locale is None else locale]
def t(pt,english):return english if en else pt
icons={
    'help':'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 0 1 6 0c0 2-3 2-3 4m0 3.5h.01"/>',
    'shield':'<path d="M12 2 3.5 5v6q0 7 8.5 11 8.5-4 8.5-11V5zM8.5 12l2.5 2.6 4.8-5.3"/>',
    'heart':'<path d="M12 21 3.8 13A5.7 5.7 0 0 1 12 5.1 5.7 5.7 0 0 1 20.2 13z"/>',
    'grid':'<rect x="3" y="3" width="7" height="7" rx="1.4"/><rect x="14" y="3" width="7" height="7" rx="1.4"/><rect x="3" y="14" width="7" height="7" rx="1.4"/><rect x="14" y="14" width="7" height="7" rx="1.4"/>',
    'plus':'<path d="M5 12h14m-7-7v14"/>','close':'<path d="m6 6 12 12M6 18 18 6"/>',
    'copy':'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 4q0-1-2-1H5Q3 3 3 5v9q0 2 2 2"/>',
    'file':'<path d="M19 9v10q0 2-2 2H6q-2 0-2-2V5q0-2 2-2h7l6 6h-6V3M8 13h7M8 17h5"/>',
}
def icon(k):return f'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">{icons[k]}</svg>'
def linksupport(label=None):
    return f'<a class="support" href="{url("apoie")}">{icon("heart")}{label or t("Apoiar","Support")}</a>'
def adspace():
    return f'<aside hidden aria-label="{t("Publicidade","Advertisements")}" data-util-ad="after-guide" class="advert"><span>{t("Publicidade","Advertisements")}</span><div class="ad-space"></div></aside>'
def page(k,content,title,desc):
    path=out/paths[k][en]/'index.html'
    path.parent.mkdir(exist_ok=True,parents=True)
    calculators=k in ['viagem','conta','energia','precos']
    link=url(k)
    lang=t('pt-BR','en')
    public=policy['indexing'] and k!='apoie'
    name=title+' · Minuto Útil'
    data={'@context':'https://schema.org','@type':'WebApplication' if k not in ('home','apoie') else 'CollectionPage' if k=='home' else 'WebPage','name':name,'url':origin+link,'description':desc,'inLanguage':lang,'author':{'@type':'Person','name':'Erick Lamperouge','url':'https://github.com/Erick-Lamperouge'}}
    if data['@type']=='WebApplication':data.update(operatingSystem='Any',applicationCategory='UtilitiesApplication',isAccessibleForFree=True)
    scripts=['site']+(['calc',k] if calculators else ['formats','documents','convert'] if k=='converter' else [])
    path.write_text(f'''<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data: blob:; connect-src 'self'; worker-src 'self' blob:; base-uri 'none'; form-action 'none'; object-src 'none'; frame-src 'none'">
<title>{esc(name)}</title><meta name="description" content="{esc(desc)}">
<meta name="author" content="Erick Lamperouge">
<meta name="robots" content="{'index,follow' if public else 'noindex,follow'}">
<meta name="google-adsense-account" content="ca-{ad['publisher']}">
<link rel="canonical" href="{origin+link}">
<link rel="alternate" hreflang="pt-BR" href="{origin+url(k,0)}">
<link rel="alternate" hreflang="en" href="{origin+url(k,1)}">
<link rel="alternate" hreflang="x-default" href="{origin+url(k,0)}">
<meta property="og:title" content="{esc(name)}"><meta property="og:description" content="{esc(desc)}"><meta property="og:url" content="{origin+link}">
<meta name="theme-color" content="#fafbf7"><link rel="icon" href="/util/art/minuto.svg">
<link rel="stylesheet" href="/util/style.css"><link rel="stylesheet" href="/util/portal.css">
<script type="application/ld+json">{json.dumps(data,ensure_ascii=False)}</script>
{''.join(f'<script defer src="/util/{s}.js"></script>' for s in scripts)}
</head>
<body data-page="{k}" data-roads="{int(bool(roads))}">
<a href="#principal" class="skip">{t("Ir para o conteúdo","Skip to content")}</a>
<header><div class="container bar"><a class="brand" href="{url('home')}"><img width="43" height="43" src="/util/art/minuto.svg" alt="">Minuto Útil</a>
<div class="controls">
<div class="fontctl" role="group" aria-label="{t("Tamanho do texto","Text size")}"><button type="button" id="less" aria-label="{t("Diminuir texto","Decrease text size")}">A−</button><button type="button" id="more" aria-label="{t("Aumentar texto","Increase text size")}">A+</button></div>
<button type="button" class="help" id="help" aria-label="{t("Ajuda","Help")}" aria-haspopup="dialog">{icon('help')}<span>{t("Ajuda","Help")}</span></button>
<a class="switch" hreflang="{t('en','pt-BR')}" href="{url(k,not en)}" aria-label="{t('Read in English','Ler em português')}">{t("EN","PT")}</a>
{linksupport() if k!='apoie' else ''}</div></div></header>
<main id="principal" class="container">{content}
{adspace() if k!='apoie' else ''}
</main>
<footer><div class="container foot"><span><a href="/"><strong>Senhorita Minuto<span class="dot">.</span></strong></a> · <a href="https://github.com/Erick-Lamperouge" rel="noreferrer">Erick Lamperouge</a></span>
<button type="button" class="privacy" id="privacy" aria-haspopup="dialog">{icon('shield')}{t("Seus dados","Your data")}</button>
<a href="/privacidade/">{t("Privacidade do portal","Portal privacy")}</a></div></footer>
<dialog id="info" aria-labelledby="infoTitle"><form method="dialog"><button aria-label="{t('Fechar','Close')}" class="circle">{icon('close')}</button></form><h2 id="infoTitle"></h2><div id="infoBody"></div><form method="dialog"><button class="primary">{t('Entendi','Got it')}</button></form></dialog>
</body></html>''',encoding='utf-8')

def option(label):return f'<summary>{label}{icon("plus")}</summary>'
def pair(a,b):return f'<div class="twocol">{a}{b}</div>'
def field(id,label,eg='',unit='',v='',integer=False,req=True,hint=''):
    eg=eg.replace(',','.') if en else eg
    return f'''<div class="field"><label for="{id}">{label}</label>
    <div class="inputbox"><input type="text" id="{id}" inputmode="{'numeric' if integer else 'decimal'}" autocomplete="off" maxlength="18" aria-describedby="{id}-err{(' '+id+'-hint') if hint else ''}" {'required' if req else ''} placeholder="{eg}" value="{v}"><span id="{id}-unit" {'data-money' if unit=='$' else ''}>{t('R$','$') if unit=='$' else unit}</span></div>
    <small class="err" id="{id}-err"></small>{f'<small class="hint" id="{id}-hint">{hint}</small>' if hint else ''}</div>'''
def select(id,label,opts,sel=None):
    return f'<div class="field"><label for="{id}">{label}</label><select id="{id}">'+''.join(f'<option value="{key}" {"selected" if key==sel else ""}>{name}</option>' for key,name in opts.items())+f'</select><small class="err" id="{id}-err"></small></div>'
def check(id,label):return f'<label class="check"><input type="checkbox" id="{id}"> {label}</label>'
def currency():
    return select('currency',t('Moeda','Currency'),dict.fromkeys([])|{x:x for x in 'BRL USD EUR GBP CAD AUD NZD CHF MXN ARS CLP COP PEN UYU PYG JPY KRW CNY INR ZAR AOA MZN CVE'.split()},t('BRL','USD'))
def heading(k,h,d):
    return f'''<div class="sub"><a class="all" href="{url("home")}">{icon("grid")}{t("Todas as ferramentas","All tools")}</a>
    <h1>{h}</h1><p>{d}</p></div>'''
def card(k,x,big):
    name,desc,cta,*_=x
    return f'''<a class="card {'major' if big else 'minor'} {k}" href="{url(k)}"><img src="/util/art/{k}.svg" class="art" alt="" draggable="false">
    <div class="card-copy"><h2>{name}</h2><p>{desc}</p><span class="{'primary' if big else 'line-link'}">{cta}</span></div></a>'''
def tool(k,form,guide):
    name,desc,cta,title,lead,meta=tools[k]
    split=k=='conta'
    conv=k=='converter'
    actions=f'''<div class="action">{'' if split else '<button class="primary" id="go" type="submit">'+cta+'</button>'}<button class="clear" type="reset">{t("Limpar","Clear")}</button></div>'''
    example='' if conv else f'<button class="line-link" type="button" id="example">{t("Usar exemplo","Try example")}</button>'
    top='' if conv else f'<div class="task-head"><h2>{name}</h2>{example}</div>'
    waiting=t('Escolha o formato e converta para baixar a sua cópia.','Select a format, then convert to download your copy.') if conv else t('Use um exemplo ou preencha os campos para começar.','Try the example or fill in the fields to start.')
    answer=f'''<section class="answer {k}" aria-label="{t("Resultado","Result")}" tabindex="-1" id="answer">
    <div id="waiting"><img class="side-art" src="/util/art/{k}.svg" alt=""><h2>{t("Seu arquivo","Your file") if conv else t("Seu resultado","Your result")}</h2><p>{waiting}</p></div>
    <div id="output" aria-live="polite" aria-atomic="true"></div>
    <button type="button" class="outline" id="copy" hidden>{icon("copy")} {t("Copiar resultado","Copy result")}</button><small id="copied" role="status"></small></section>'''
    content=heading(k,title,lead)+f'''<noscript>{t("Ative o JavaScript para usar a ferramenta.","Enable JavaScript to use this tool.")}</noscript>
    <div class="workspace"><form id="work" novalidate autocomplete="off" class="task">
    {top}{form}{actions}</form>{answer}</div>
    <section id="thanks" class="byline"><div><b>{t('Uma ferramenta de','A tool by')} Erick Lamperouge</b><p>{t("O uso é gratuito. Se quiser ajudar a manter o projeto, o apoio é voluntário.","Free to use. You can help keep this project going with a voluntary contribution.")}</p></div>
    {linksupport(t('Apoiar o projeto','Support this project'))}</section>
    <section class="guide"><h2>{guide[0]}</h2>{''.join('<p>'+text+'</p>' for text in guide[1:])}</section>'''
    page(k,content,meta,lead+' '+desc)

def trip():
    system=select('system',t('Medidas','Units'),{'km':'km · km/L','l100':'km · L/100 km','mi':'mi · mpg (US)','uk':'mi · mpg (UK)'})
    def city(id,label,eg):
        return f'<div class="field"><label for="{id}">{label}</label><div class="inputbox"><input type="text" id="{id}" placeholder="{eg}" list="{id}-cities" maxlength="140" autocomplete="off"></div><datalist id="{id}-cities"></datalist></div>'
    cities=pair(city('start',t('De','From'),'Recife, PE'),city('end',t('Até','To'),'Campina Grande, PB'))
    local=t('As sugestões incluem o Brasil e cidades de outros países. Pode digitar um lugar que não esteja na lista.','Suggestions include Brazilian and international cities. You can also enter a place not listed.')
    if roads:
        local+=' '+t('Selecione duas sugestões brasileiras para ver a distância estimada, quando disponível.','Select two Brazilian cities from the list for a distance estimate where available.')
    maps=t('Consultar no Google Maps','Check Google Maps')
    distance=field('distance',t('Distância só de ida','One-way distance'),'120','km')
    price=field('price',t('Preço por litro','Price per liter'),'6,00','$')
    eff=field('eff',t('Consumo do veículo','Fuel economy'),'12','km/L')
    return f'''<details id="city">{option(t("Escolher origem e destino","Choose origin and destination"))}
    <p>{local}</p>{cities}
    <div class="quick"><button type="button" class="outline" id="swap">{t("Inverter","Swap")}</button>
    <a id="maps" class="line-link" target="_blank" rel="noopener noreferrer" hidden>{maps}</a></div>
    <p id="road-note" role="status"></p><small class="hint">{t("O Google recebe os lugares só quando você abre o link. Confira o percurso e digite ou ajuste a distância abaixo.","Google receives the places only when you open the link. Check the route and enter or adjust the distance below.")}</small></details>
    {distance}{check('back',t('Incluir volta pelo mesmo caminho','Include return on the same route'))}
    {pair(price,eff)}
    <details id="measure">{option(t("Não sei o consumo","Calculate my fuel economy"))}
    <p>{t("Use a distância rodada entre dois tanques cheios e a quantidade de combustível do segundo abastecimento.","Use the distance between two full tanks and the fuel purchased on the second fill.")}</p>
    {pair(field('road',t('Distância rodada','Distance traveled'),'360','km',req=False),field('litres',t('Combustível','Fuel added'),'30','L',req=False))}
    <button class="outline" type="button" id="use-eff">{t("Usar esse consumo","Use this value")}</button><p id="measured" role="status"></p></details>
    <details id="extras">{option(t("Pedágios e divisão da conta","Tolls and cost sharing"))}
    {pair(field('tolls',t('Pedágios no trajeto todo','Tolls for the entire trip'),'20,00','$',req=False),field('people',t('Pessoas no carro','People in the car'),'2',v='1',integer=True))}</details>
    <details id="duration">{option(t("Tempo e comparação de velocidades","Time and speed comparison"))}
    {field('speed',t('Velocidade média','Average speed'),'80','km/h',req=False,hint=t('O tempo não inclui paradas. O custo usa o consumo informado.','Time excludes stops. Your fuel economy determines the cost.'))}
    {check('compare',t('Comparar com outra velocidade','Compare with a different speed'))}
    <div id="second" hidden>{pair(field('speed2',t('Outra média','Other speed'),'90','km/h'),field('eff2',t('Consumo nessa média','Economy at this speed'),'11','km/L'))}</div></details>
    {pair(currency(),system)}
    <small class="hint">{t('A unidade muda como os valores são lidos. Use os números da unidade escolhida.','Units change how numbers are interpreted. Enter values in the selected units.')}</small>'''
def prices():
    def package(n):
        units={'g':'g','kg':'kg','ml':'mL','l':'L','un':t('unidade','unit'),'oz':'oz','lb':'lb'}
        return f'''<fieldset class="pack"><legend>{t("Embalagem","Pack")} {n.upper()}</legend>
        <div class="packs">{field(n+'p',t('Preço total','Total price'),'12,90','$')}{field(n+'q',t('Quantidade','Quantity'),'800' if n=='a' else '1,2')}{select(n+'u',t('Medida','Unit'),units,'g' if n=='a' else 'kg')}</div></fieldset>'''
    return package('a')+package('b')+f'''<details>{option(t("Kits e descontos","Multipacks and discounts"))}
    <p>{t("Em um kit, informe acima o preço de todo o kit e a quantidade de uma embalagem. Abaixo, indique quantas vêm juntas.","For a multipack, enter the full pack price and the size of one item above. Below, enter the number of items included.")}</p>
    {''.join(pair(field(k+'n',t('Embalagens','Items')+' '+k.upper(),'1',v='1',integer=True),field(k+'d',t('Desconto','Discount')+' '+k.upper(),'0','%',v='0',req=False)) for k in ['a','b'])}</details>{currency()}'''
def energy():
    return f'''{select('kind',t('O que a etiqueta informa?','What does the label show?'),{'w':t("Potência em watts (W)","Power in watts (W)"),'va':t("Tensão, corrente e fator de potência","Voltage, current and power factor"),'kwh':t("Consumo medido em kWh","Measured energy in kWh")})}
    <div id="power">{field('watts',t('Potência do aparelho','Appliance power'),'1500','W',hint=t('110, 127 e 220 V indicam a tensão. Se já tem a potência em W, use esse valor diretamente.','110, 127 and 220 V are voltages. When the label shows watts, use that figure directly.'))}</div>
    <div id="va" hidden><p>{t("Só para corrente alternada monofásica. Use os valores correspondentes à mesma tensão e condição de uso.","For single-phase AC only. Use values for the same voltage and operating conditions.")}</p>
    {pair(field('volts',t('Tensão','Voltage'),'220','V'),field('amps',t('Corrente','Current'),'5','A'))}
    {field('pf',t('Fator de potência','Power factor'),'0,90',hint=t('Maior que 0 e até 1. Se não souber, prefira a potência em W ou o consumo medido.','Above 0 and up to 1. If unknown, use the wattage or measured energy option.'))}</div>
    <div id="measured-kwh" hidden>{field("kwh",t("Consumo no período","Energy for the period"),"15","kWh")}</div>
    <div id="time">{pair(field('hours',t('Horas por dia','Hours per day'),'2', 'h','0',True,False),field('mins',t('Minutos adicionais','Additional minutes'),'30','min','0',True,False))}</div>
    {pair(field('days',t('Dias de uso','Days of use'),'30',v='30',integer=True),field('rate',t('Preço por kWh','Price per kWh'),'0,95','$'))}{currency()}'''
def split():
    return f'''{pair(field("amount",t("Valor da conta","Bill amount"),"100,00","$"),field("people",t("Quantas pessoas?","How many people?"),"3",integer=True))}
    <div id="live" role="status" aria-atomic="true"></div>
    <details id="gratuity">{option(t("Acrescentar gorjeta","Add a tip"))}
    <div class="tips" role="group" aria-label="{t("Gorjeta","Tip")}">{''.join(f'<button type="button" data-tip="{v}">{v}%</button>' for v in (0,10,12,15,20))}</div>
    {field('tip',t('Gorjeta ou serviço','Tip or service charge'),'10','%',v='0',req=False,hint=t("Se o serviço já está no total, use 0%.","Use 0% if service is already included."))}</details>
    {check('weighted',t('Dividir em partes diferentes','Split by shares'))}
    <div id="weights" hidden><p>{t("Uma parte vale 1. Quem paga o dobro fica com 2. Para meia parte, use 0,5.","Use 1 for a full share, 2 for a double share and 0.5 for half a share.")}</p><div id="parts"></div></div>{currency()}'''
def converter():
    return f'''<div class="drop" id="drop"><label for="files" id="pick">{icon('file')}<strong>{t("Escolher arquivos","Choose files")}</strong><span>{t("ou arrastar e soltar aqui","or drag and drop here")}</span>
    <input type="file" id="files" accept=".pdf,application/pdf,image/png,image/jpeg,image/webp,.jpg,.jpeg,.png,.webp,.docx" multiple aria-describedby="formats"></label></div>
    <small class="hint" id="formats">{t("PDF, JPG, PNG, WebP ou Word (.docx). Até 10 arquivos e 25 MB por vez, sem limite diário.","PDF, JPG, PNG, WebP or Word (.docx). Up to 10 files and 25 MB per batch, no daily quota.")}</small>
    <div id="selection" aria-live="polite"></div>
    {select('format',t("O que deseja fazer?","What would you like to do?"),{'pdf':'PDF'})}
    <div id="options"></div><p id="description" class="hint"></p><p id="failure" role="alert" tabindex="-1"></p>
    <p class="local">{icon("shield")} {t("A conversão acontece neste aparelho.","Files are processed on this device.")}</p>'''

def donate():
    markup=(dist/('futebolando/en/support/' if en else 'futebolando/apoie/')/'index.html').read_text()
    title=t('Apoie o Minuto Útil','Support Minuto Útil')
    lead=t('O projeto é de Erick Lamperouge. As ferramentas são gratuitas, com ou sem contribuição.','Created by Erick Lamperouge. All tools are free to use, whether or not you contribute.')
    parts=[]
    for s in support:
        k=s['id']
        qr=''
        note=t('Chave de e-mail. Confira o destinatário no seu banco antes de confirmar.','Email key. Check the recipient in your banking app before confirming.')
        if k!='pix':
            qr=re.search(f'<svg data-support-qr="{k}".*?</svg>',markup,re.S)[0]
            assert s['copyValue'] in markup and not re.search(r'script|onload|href=',qr,re.I)
            note=esc(s['network'])+(' · '+t('Sem tag de destino','No destination tag') if k=='xrp' else '')
        label=t('Copiar chave Pix','Copy Pix key') if k=='pix' else t('Copiar endereço','Copy address')+' '+s['label']
        parts.append(f'''<details class="fund" {"open" if k=="pix" else ""}>{option(esc(s['label']))}<div class="method">{qr}<div>
            <p>{note}</p><code id="pay-{k}">{esc(s['copyValue'])}</code><button type="button" class="outline" data-copy="{k}">{icon('copy')}{label}</button><small role="status"></small></div></div></details>''')
    page('apoie',heading('apoie',title,lead)+f'''<div class="payment"><h2>Pix</h2>{parts[0]}<h2>{t("Criptomoedas","Cryptocurrencies")}</h2><p>{t("Confira a rede e o endereço na carteira. Cada QR Code contém só o endereço público. Nenhuma das opções pede senha ou chave privada.","Check the network and address in your wallet. Each QR code contains only the public address. No option requires your password or private key.")}</p>{''.join(parts[1:])}</div>''',title,lead)
for en in (0,1):
    tools={
    'viagem':t(['Custo da viagem','Calcule o gasto com combustível e pedágios.','Calcular viagem','Quanto vou gastar na viagem?','Use a distância de ida ou consulte um trajeto entre cidades.','Calculadora de combustível e custo de viagem'],['Trip cost','Estimate fuel costs and tolls.','Plan trip','How much will my trip cost?','Enter a one-way distance or look up a route between cities.','Fuel and road trip cost calculator']),
    'converter':t(['Converter arquivos','Junte ou reduza PDFs e converta fotos e documentos.','Converter arquivo','Converter arquivos','Escolha o arquivo para ver os formatos disponíveis. Tudo é processado neste aparelho.','Conversor de PDF, Word e imagens no navegador'],['Convert files','Merge or compress PDFs and convert images and documents.','Convert files','Convert files','Choose a file to see the available formats. All processing stays on this device.','PDF, Word and image converter in your browser']),
    'precos':t(['Comparar preços','Descubra qual embalagem sai mais em conta.','Comparar','Qual embalagem compensa?','Compare pelo preço por quilo, litro ou unidade.','Comparador de preços por kg, litro ou unidade'],['Compare prices','Find out which pack is better value.','Compare','Which pack costs less?','Compare prices per kilogram, liter or item.','Compare prices by weight, volume or unit']),
    'energia':t(['Gasto de energia','Veja quanto um aparelho custa na conta de luz.','Calcular gasto','Quanto o aparelho gasta?','Use a etiqueta do aparelho e o preço do kWh da sua conta de luz.','Calculadora de consumo de energia elétrica em kWh'],['Energy cost','Estimate the electricity cost of an appliance.','Estimate cost','What does my appliance cost?','Use the appliance label and your electricity rate per kWh.','Appliance electricity usage and cost calculator']),
    'conta':t(['Dividir a conta','Divida o valor entre as pessoas, com ou sem gorjeta.','Dividir conta','Quanto cada pessoa paga?','Digite o total e o número de pessoas. O resultado aparece na hora.','Dividir conta com gorjeta e valores diferentes'],['Split the bill','Share a bill equally or by different amounts.','Split bill','How much does each person pay?','Enter the total and the number of people for an instant result.','Split a bill with tips or weighted shares'])}
    intro=f'''<div class="welcome"><h1>{t("O que você quer","What would you like to")} <span>{t("fazer?","do?")}<svg viewBox="0 0 165 14" preserveAspectRatio="none" aria-hidden="true"><path d="M3 12Q73 -4 161 7Q89 4 4 14Z" fill="#f1a831"/></svg></span></h1><p>{t("Ferramentas simples e gratuitas para o dia a dia.","Simple, free tools for everyday tasks.")}</p></div>
    <nav aria-label="{t('Ferramentas','Tools')}" class="cards">{''.join(card(k,v,i<2) for i,(k,v) in enumerate(tools.items()))}</nav>
    <section class="byline home-credit"><img width="104" height="76" src="/util/art/trena.svg" alt="{t('Trena, mascote do Minuto Útil','Trena, our toolbox mascot')}"><div><h2>{t('Feito por Erick Lamperouge','Made by Erick Lamperouge')}</h2><p>{t('A Trena cuida das ferramentas da Senhorita Minuto. Você pode ajudar a manter o projeto.','Trena looks after the tools at Senhorita Minuto. You can help keep the project going.')}</p></div>{linksupport(t('Apoiar o projeto','Support this project'))}</section>'''
    page('home',intro,t('Ferramentas gratuitas para o dia a dia','Free everyday tools'),t('Calcule viagens e consumo de energia, converta arquivos, compare preços e divida a conta.','Plan trips, convert files, compare prices, estimate energy costs and split bills.'))
    source=t('Cidades brasileiras','Brazilian cities')+' · <a href="https://github.com/kelvins/municipios-brasileiros" rel="noreferrer">Kelvin S. do Prado</a>. '+t('Outras cidades','Other cities')+' · <a href="https://github.com/datasets/world-cities" rel="noreferrer">GeoNames / DataHub</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. '+t('Nomes e regiões normalizados para pesquisa.','Names and regions adapted for search.')
    if roads:
        source+=' '+t('Distâncias rodoviárias de maio de 2024, arredondadas a 200 m. A base usa a mesma estimativa na ida e na volta. Verifique o percurso atual.','May 2024 road estimates, rounded to 200 m. The source uses the same distance in both directions. Check the current route.')+' <a href="https://doi.org/10.5281/zenodo.11400243">Raphael Saldanha</a> · <a href="https://rfsaldanha.github.io/data-projects/brazil_road_distances.html">' + t('Método','Method') + '</a> · OSRM · <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>.'
        source+=' <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.' if roads=='cc-by-4.0' else ' <a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0 1.0</a>.'
    tool('viagem',trip(),t(['Como calcular a gasolina de uma viagem','Divida a distância pelo consumo em km/L e multiplique pelo preço do litro. Para 120 km, um carro que faz 12 km/L usa 10 litros. A R$ 6 por litro, são R$ 60, antes dos pedágios.','A velocidade média ajuda a estimar o tempo sem paradas. Para comparar custos, informe o consumo nas duas condições. O trânsito e a carga também podem alterar o gasto.',source],
    ['How to calculate fuel cost','Divide distance by fuel economy, then multiply by price per unit of fuel. A 120-mile trip at 30 mpg uses four gallons. At $4 per gallon, that costs $16 before tolls.','Average speed estimates driving time without stops. Comparing costs requires the fuel economy at both speeds. Traffic and vehicle load can also affect fuel use.',source]))
    tool('converter',converter(),t(['Como escolher o formato','Para juntar documentos, escolha dois ou mais PDFs e ajuste a ordem. Para enviar fotos em um arquivo só, selecione as imagens e escolha PDF. PNG mantém transparência. JPG costuma funcionar bem para fotografias.','O modo de redução de PDF cria uma cópia visual. Prefira o original para formulários, assinaturas ou texto pesquisável. A conversão entre Word e PDF recupera texto simples, sem reproduzir o layout. Não há reconhecimento de texto em fotos.','A ferramenta não verifica vírus. Use arquivos de origem conhecida, mantenha o navegador atualizado e confira o resultado antes de enviá-lo.'],
    ['Choosing a format','To merge documents, select multiple PDFs and put them in order. To send photos together, select the images and choose PDF. PNG preserves transparency. JPG often works well for photos.','PDF compression creates a visual copy. Keep the original for forms, signatures or searchable text. Word and PDF conversions are text-only and do not reproduce the original layout. Scanned pictures are not transcribed.','This tool does not scan for viruses. Use trusted files, keep your browser updated and check the result before sharing it.']))
    tool('precos',prices(),t(['Preço por quantidade','Um pacote de 800 g por R$ 14 custa R$ 17,50 por kg. Já 1,2 kg por R$ 19 sai por cerca de R$ 15,83 por kg. Compare a mesma medida e considere quanto você realmente vai usar.','Em uma promoção leve 3 e pague 2, informe o valor que será pago pelos dois e indique três embalagens no kit. Não desconte o benefício duas vezes.'],['Compare like quantities','An 800 g pack at $14 costs $17.50 per kg. A 1.2 kg pack for $19 costs about $15.83 per kg. Consider how much you will actually use.','For a three-for-two offer, enter the price you actually pay for two and set the pack count to three. Apply the offer only once.']))
    tool('energia',energy(),t(['Volts, watts e consumo','V mede a tensão e W mede a potência. Um aparelho que consome 1.500 W por 20 minutos por dia usa 15 kWh em 30 dias, tanto em 127 V quanto em 220 V, se mantiver a mesma potência.','A potência pode variar no uso. Para uma geladeira ou ar-condicionado, prefira o consumo medido no período. O custo é o total de kWh multiplicado pela tarifa, sem cobranças fixas.'],['Volts, watts and energy','Volts measure voltage. Watts measure power. Using 1,500 W for 20 minutes a day for 30 days uses 15 kWh at either 120 or 230 V if the actual power stays the same.','Appliances may cycle on and off. For air conditioners or refrigerators, measured consumption is more reliable. Costs use your rate per kWh and exclude fixed charges.']))
    tool('conta',split(),t(['Como ficam os centavos?','Ao dividir R$ 100 entre três pessoas, uma paga R$ 33,34 e as outras pagam R$ 33,33 cada. A soma bate com a conta.','Para dividir por participação, use pesos. Em uma conta de R$ 80 com pesos 2, 1 e 1, as três pessoas pagam R$ 40, R$ 20 e R$ 20.'],['What about leftover cents?','For $100 split three ways, one person pays $33.34 and the other two pay $33.33 each. The shares always add up to the total.','For unequal shares on an $80 bill, weights of 2, 1 and 1 result in payments of $40, $20 and $20.']))
    donate()
if policy['indexing']:
    (out/'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join(f'<url><loc>{origin}{url(k,i)}</loc></url>\n' for k in paths if k!='apoie' for i in (0,1))+'</urlset>\n')
print('Minuto Util | 14 pages | PT + EN | optional road data',roads)

