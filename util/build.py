"""Public, static PT and EN pages. Render after the original portal and blogs."""
from pathlib import Path
from hashlib import sha256
import json,re,shutil,sys,os
from html import escape as esc
from roads import index_roads
from instructions import dialogs
from extras import extra_tools
import studio, bingo, pdf_tasks, tuner, practice
from suite import make_tools, new_keys, copy_media
new_keys.update(studio.MODULES)
new_keys.update(('bingo','afinador'))
src=Path(__file__).resolve().parent
root=src.parent
room=json.loads((root/'bingo-room/config.json').read_text())['endpoint']
if room not in (None,'https://senhorita-minuto-bingo.vercel.app/api/room'):
    raise ValueError('Unexpected bingo service')
dist=root/'dist'
out=dist/'util'
# The two entrances use the same Astro shell and shared mascots as the portfolio.
expected={'index.html','en/index.html'}
if {p.relative_to(out).as_posix() for p in out.rglob('*') if p.is_file()}!=expected:
    raise RuntimeError('Run the clean Astro build before the utility build')
for p in expected:
    if 'data-utility-language=' not in (out/p).read_text():raise RuntimeError('Unexpected portal at '+p)
shutil.copytree(src/'assets',out,dirs_exist_ok=True)
for module in ('celebrations.js', 'holiday-art.js'):
    shutil.copy(root/'src/scripts/mascot'/module, out/module)
copy_media(root, out)
studio.copy_studio(root,out)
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
catalog=json.loads((src/'catalog.json').read_text(encoding='utf-8'))
assert set(practice.CASES)==set(catalog)
paths={'home':['','en/']}
for key,entry in catalog.items():
    slugs=[entry[lang]['slug'] for lang in ('pt-BR','en')]
    if not all(re.fullmatch(r'[a-z0-9-]+',slug) for slug in slugs):
        raise ValueError('Invalid utility route')
    paths[key]=[slugs[0]+'/', 'en/'+slugs[1]+'/']
paths['apoie']=['apoie/', 'en/support/']
if len({path for pair in paths.values() for path in pair})!=2*len(paths):
    raise ValueError('Duplicate utility route')
def url(k,locale=None):return '/util/'+paths[k][en if locale is None else locale]
def t(pt,english):return english if en else pt
icons={
    'converter':'<path d="M17 9V7l-5-5H5a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h11a1 1 0 0 0 1-1M12 2v6h5M8 15h14m-4-4 4 4-4 4"/>',
    'energia':'<path d="M14 2 4 14h7l-1 8 10-12h-7z"/>',
    'precos':'<path d="M3 4h10l9 9-9 9-10-10z"/><circle cx="8" cy="9" r="1.5"/>',
    'viagem':'<path d="M7 20h10a4 4 0 0 0 0-8H7a4 4 0 0 1 0-8h8"/><circle cx="18" cy="4" r="2.5"/><circle cx="5" cy="20" r="2.5"/>',
    'conta':'<circle cx="12" cy="12" r="10"/><path d="M7 12h10m-5-4h.01M12 16h.01"/>',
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
def bingo_asset(module,ext):
    # Keep the settings dialog and its cached scripts on the same version.
    source=src/'assets'/(module+ext)
    name=module+'-'+sha256(source.read_bytes()).hexdigest()[:12]
    shutil.copyfile(source,out/(name+ext))
    return name

def page(k,content,title,desc):
    path=out/paths[k][en]/'index.html'
    path.parent.mkdir(exist_ok=True,parents=True)
    calculators=k in {'viagem','precos','conta','energia'}
    link=url(k)
    lang=t('pt-BR','en')
    public=policy['indexing'] and k!='apoie'
    pdf=k in pdf_tasks.TASKS
    name=title+(' | Senhorita Minuto' if k=='converter' or pdf else ' · Minuto Útil')
    data={'@context':'https://schema.org','@type':'WebApplication' if k!='apoie' else 'WebPage','name':name,'url':origin+link,'description':desc,'inLanguage':lang,'author':{'@type':'Person','name':'Erick Lamperouge','url':'https://github.com/Erick-Lamperouge'}}
    if data['@type']=='WebApplication':data.update(operatingSystem='Any',applicationCategory='UtilitiesApplication',isAccessibleForFree=True)
    if k=='converter':
        data.update(featureList=t(['Word em PDF', 'PDF em Word', 'Juntar PDFs', 'Imagens em PDF', 'TXT em PDF', 'PDF em Excel e CSV', 'Excel em PDF e CSV', 'CSV em Excel e PDF', 'PDF em JPG e PNG'], ['Word to PDF', 'PDF to Word', 'Merge PDFs', 'Images to PDF', 'TXT to PDF', 'PDF to Excel and CSV', 'Excel to PDF and CSV', 'CSV to Excel and PDF', 'PDF to JPG and PNG']))
    media=k=='midia'
    media_permissions=" 'wasm-unsafe-eval'" if media or k in studio.WASM else ''
    local_media="media-src 'self' blob:;" if media else ''
    extra_css='<link rel="stylesheet" href="/util/suite.css">' if k in new_keys else ''
    if k!='apoie': extra_css+='<link rel="stylesheet" href="/util/practice.css">'
    if k=='bingo': extra_css+='<link rel="stylesheet" href="/util/'+bingo_asset('bingo','.css')+'.css">'
    if k=='afinador':
        extra_css+='<link rel="stylesheet" href="/util/afinador.css">'
        data.update(featureList=t(['Violão de 6, 7 ou 12 cordas','Detecção de notas pelo microfone','Notas de referência','Afinador cromático'],
                                 ['6, 7 or 12-string guitar','Microphone pitch detection','Reference pitches','Chromatic tuner']))
    if k=='relogio': extra_css+='<link rel="stylesheet" href="/util/relogio.css">'
    if k in studio.MODULES: extra_css+='<link rel="stylesheet" href="/util/studio.css">'
    scripts=['site']+([k] if k in new_keys else ['calc',k] if calculators else ['formats','word','sheets','documents','convert'] if k=='converter' else [] if k=='apoie' else (['lib/qrcode'] if k=='qr' else [])+['everyday'])
    if k=='afinador':scripts=['site','tuner-core','afinador']
    if k=='bingo':
        scripts=['site','lib/qrcode','sorteio']+[bingo_asset(module,'.js') for module in ('bingo-engine','bingo-print','bingo-live','bingo')]
    if k in studio.MODULES:scripts=['site','studio',studio.MODULES[k]]
    if pdf:
        scripts=['site']+(['formats'] if k not in ('juntarpdf','comprimirpdf') else [])+(['word'] if k=='wordpdf' else [])+['documents','pdf-tasks']
        preview = {'pdfword':t('Prévia do texto','Text preview'),
                   'pdfjpg':t('Página avulsa ou arquivo ZIP','Single page or ZIP archive'),
                   'comprimirimagem':t('Limite em kB','Size limit in kB')}.get(k,t('Prévia do PDF','PDF preview'))
        data.update(featureList=[catalog[k][lang]['action'],preview])
    path.write_text(f'''<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'{media_permissions}; {local_media} style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data: blob:; connect-src 'self'{(' '+room) if room and k=='bingo' else ''}; worker-src 'self' blob:; base-uri 'none'; form-action 'none'; object-src 'none'; frame-src 'none'">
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
<link rel="stylesheet" href="/util/style.css"><link rel="stylesheet" href="/compartilhar.css"><link rel="stylesheet" href="/util/portal.css">
{'<link rel="stylesheet" href="/util/converter.css">' if k=='converter' or pdf else ''}
<link rel="stylesheet" href="/util/paper.css">{extra_css}
<script defer src="/compartilhar.js"></script>
<script type="application/ld+json">{json.dumps(data,ensure_ascii=False)}</script>
{''.join(f'<script defer src="/util/{s}.js"></script>' for s in scripts)}
</head>
<body data-page="{k}"{f' data-roads="{int(bool(roads))}"' if k=='viagem' else ''}>
<a href="#principal" class="skip">{t("Ir para o conteúdo","Skip to content")}</a>
<header><div class="container bar"><a class="brand" href="{url('home')}"><img width="43" height="43" src="/util/art/minuto.svg" alt="">Minuto Útil</a>
<div class="controls">
<div class="fontctl" role="group" aria-label="{t("Tamanho do texto","Text size")}"><button type="button" id="less" aria-label="{t("Diminuir texto","Decrease text size")}">A−</button><button type="button" id="more" aria-label="{t("Aumentar texto","Increase text size")}">A+</button></div>
<button type="button" class="help" id="help" aria-label="{t("Ajuda","Help")}" aria-haspopup="dialog">{icon('help')}<span>{t("Ajuda","Help")}</span></button>
<a class="switch" hreflang="{t('en','pt-BR')}" href="{url(k,not en)}" aria-label="{t('Read in English','Ler em português')}">{t("EN","PT")}</a>
{linksupport() if k!='apoie' else ''}</div></div></header>
<main id="principal" class="container">{content}
{adspace() if k!='apoie' else portal_invite()}
</main>
<footer><div class="container foot"><span><a href="/"><strong>Senhorita Minuto<span class="dot">.</span></strong></a> · <a href="https://github.com/Erick-Lamperouge" rel="noreferrer">Erick Lamperouge</a></span>
<button type="button" class="privacy" id="privacy" aria-haspopup="dialog">{icon('shield')}{t("Seus dados","Your data")}</button>
<a href="/privacidade/">{t("Privacidade do portal","Portal privacy")}</a></div></footer>
{dialogs(k,t,calculators)}
<dialog id="info" aria-labelledby="infoTitle"><form method="dialog"><button aria-label="{t('Fechar','Close')}" class="circle">{icon('close')}</button></form><h2 id="infoTitle"></h2><div id="infoBody"></div><form method="dialog"><button class="primary">{t('Entendi','Got it')}</button></form></dialog>
</body></html>''',encoding='utf-8')

def option(label):return f'<summary>{label}{icon("plus")}</summary>'
def pair(a,b):return f'<div class="twocol">{a}{b}</div>'
def field(id,label,eg='',unit='',v='',integer=False,req=True,hint=''):
    eg=eg.replace(',','.') if en else eg
    return f'''<div class="field"><label for="{id}">{label}</label>
    <div class="inputbox"><input type="text" id="{id}" inputmode="{'numeric' if integer else 'decimal'}" autocomplete="off" maxlength="18" aria-describedby="{id}-err{(' '+id+'-hint') if hint else ''}" {'required' if req else ''} placeholder="{eg}" value="{v}"><span id="{id}-unit" {'data-money' if unit=='$' else ''}>{t('R$','$') if unit=='$' else unit}</span></div>
    <small class="err" id="{id}-err"></small>{f'<small class="hint" id="{id}-hint">{hint}</small>' if hint else ''}</div>'''
def select(id,label,opts,sel=None,described_by=''):
    description=f' aria-describedby="{described_by}"' if described_by else ''
    return f'<div class="field"><label for="{id}">{label}</label><select id="{id}"{description}>'+''.join(f'<option value="{key}" {"selected" if key==sel else ""}>{name}</option>' for key,name in opts.items())+f'</select><small class="err" id="{id}-err"></small></div>'
def check(id,label):return f'<label class="check"><input type="checkbox" id="{id}"> {label}</label>'
def currency():
    return select('currency',t('Moeda','Currency'),dict.fromkeys([])|{x:x for x in 'BRL USD EUR GBP CAD AUD NZD CHF MXN ARS CLP COP PEN UYU PYG JPY KRW CNY INR ZAR AOA MZN CVE'.split()},t('BRL','USD'))
def introduction(k,title,lead,privacy=''):
    conv=k=='converter' or k in pdf_tasks.TASKS
    marker='convert-title' if conv else 'tool-title'
    free=t(['Grátis','Sem cadastro','Sem comprar créditos'],['Free','No sign-up','No credits to buy'])
    promise='<ul class="promise">'+''.join(f'<li>{word}</li>' for word in free)+'</ul>' if k!='apoie' else ''
    note=f'<p class="privacy-line">{privacy}</p>' if privacy else ''
    return f'''<section class="paper {'convert-stage' if conv else 'desk'}" aria-labelledby="{marker}">
    <div class="tool-nav"><a class="all" href="{url('home')}">{icon("grid")}{t("Todas as ferramentas","All tools")}</a>
    <div data-share-page></div></div>
    <div class="pitch"><h1 id="{marker}">{title}</h1><p class="benefit">{lead}</p>{note}{promise}</div>'''

def portal_invite():
    return f'''<a id="senhorita-minuto" class="portal-invite" href="/" target="_blank" rel="noopener" data-portal-invite>
      <img src="/util/art/senhorita-minuto.svg" width="110" height="110" loading="lazy" alt=""/>
      <span class="portal-copy"><strong>Senhorita Minuto</strong>
        <span>{t('Sobrou um minuto? Venha jogar, testar simuladores e ler histórias do futebol brasileiro.', 'Got a minute? Play games, try simulators and read stories about Brazilian football.')}</span></span>
      <span class="portal-cta">{t('Conhecer o portal','Explore the site')} <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 13 13 3M3 3h10v10"/></svg></span>
      <span class="portal-tab">{t('Abre em nova aba','Opens in a new tab')}</span>
    </a>'''

def reason(k):
    title=t("Como dá para usar de graça?", "How can it be free?")
    body=t("Seu celular ou computador faz o trabalho. Isso reduz o custo de manter o site e deixa você à vontade para usar quantas vezes quiser. Não tem plano pago, cadastro nem compra de créditos.",
           "Your phone or computer does the work. This keeps our costs down. Come back as often as you like. There are no paid plans, accounts or credits to buy.")
    if k=='converter':
        body+=t(" Você pode usar até 100 MB por vez. Arquivos grandes precisam de mais memória. Se o aparelho ficar lento, tente converter por partes. Veja os limites de cada formato abaixo.",
                " You can convert up to 100 MB at a time. Large files use more memory. If your device slows down, try smaller batches. See the limits by format below.")
    if k=='viagem':
        body+=t(" Se abrir o Google Maps, você compartilha a origem e o destino com o Google.", " Opening Google Maps shares your starting point and destination with Google.")
    return f'<details class="reason">{option(title)}<p>{body}</p></details>'

def word_guide():
    heading=t("Como converter Word em PDF","How to convert Word to PDF")
    steps=t([
        'Toque em <strong>Escolher arquivos</strong> e abra um documento do Word (.docx). No computador, você também pode arrastá-lo para a área pontilhada.',
        'Mantenha a opção <strong>Converter para PDF</strong> e use o botão com esse nome. O navegador cria uma cópia em páginas A4.',
        'Abra <strong>Ver prévia</strong> para conferir as páginas. Depois toque em <strong>Baixar PDF</strong> e guarde o Word original.'
    ],[
        'Select <strong>Choose files</strong> and open one Word document (.docx). On a computer you can also drag it into the dotted area.',
        'Keep <strong>Convert to PDF</strong> selected and press the button with the same name. Your browser creates an A4 copy.',
        'Select <strong>Preview</strong> to check the pages. Then choose <strong>Download PDF</strong> and keep the original Word file.'
    ])
    questions=t([
        ('O PDF mantém a formatação do Word?', 'O conversor reconhece títulos, negrito, itálico, sublinhado, alinhamento central e à direita, quebras manuais de página e imagens JPG e PNG incorporadas. Ele reorganiza o texto em A4 com uma fonte padrão. Tabelas viram parágrafos. Cabeçalhos e rodapés ficam de fora. Se o documento precisa ficar idêntico, exporte o PDF no editor original.'),
        ('Como converter PDF em Excel ou CSV?', 'Escolha um PDF com texto selecionável e até 50 páginas. Selecione Excel para baixar um XLSX ou CSV para importar os dados em outro programa. O conversor estima as colunas pelo espaço entre os textos. Use Conferir tabela para revisar as primeiras linhas. Digitalizações precisam de OCR.'),
        ('Como converter Excel em PDF?', 'Abra o XLSX, escolha PDF e indique o número da aba entre as abas visíveis. O PDF usa A4 e repete a primeira linha como cabeçalho. Confira a prévia. A ferramenta lê valores salvos e ignora gráficos, estilos, linhas e colunas ocultas. Para arquivos XLS antigos, salve uma cópia como XLSX.'),
        ('Como converter CSV em Excel?', 'Escolha um CSV em UTF-8 e confirme o separador. O padrão é automático. As células do XLSX são salvas como texto para preservar códigos com zeros à esquerda. Também é possível converter XLSX em CSV ou criar um PDF a partir do CSV.'),
        ('Como converter pelo celular?', 'No seletor de arquivos, escolha o DOCX na pasta onde você o salvou. Se aparecer a galeria de fotos, procure a opção de abrir arquivos. Depois de converter, toque em Baixar PDF e confira a pasta de downloads ou o app Arquivos.'),
        ('Por que meu arquivo .doc não abre?', 'O formato antigo .doc precisa ser convertido pelo editor de texto. Abra o documento, escolha Salvar como e selecione Documento do Word (.docx). Mudar apenas a extensão do nome não converte o arquivo.'),
        ('Como converter PDF em Word ou em imagem?', 'Escolha um PDF. Para editar o texto, selecione Word (.docx). Essa opção extrai só o texto selecionável, sem a diagramação. Fotos de texto e digitalizações precisam de reconhecimento de caracteres (OCR). Para salvar uma página como JPG, PNG ou WebP, escolha o formato e digite o número da página. Para salvar todas de uma vez, escolha JPG ou PNG em ZIP.'),
        ('Qual o tamanho máximo?', 'PDF, Word (DOCX), Excel (XLSX) e fotos aceitam até 100 MB no total por vez. Para CSV, o limite é 2 MB. Para TXT, são 800 kB e até 180 mil caracteres. As fotos podem ter até 32 megapixels. Dentro do Word, cada imagem pode ter até 32 MB. Textos longos, planilhas grandes e PDFs com muitas páginas podem precisar ser divididos.'),
        ('Posso juntar fotos ou PDFs?', 'Sim. Escolha até dez fotos ou até dez PDFs, com 100 MB no total. Use Subir para ajustar a ordem. Cada foto ocupa uma página. Ao juntar PDFs, links e anotações ficam de fora. Para documentos assinados ou com formulários, guarde o original.'),
        ('Quais outros formatos estão disponíveis?', 'Um TXT em UTF-8 pode virar PDF ou Word. Para fazer o caminho inverso, abra o DOCX ou PDF e escolha TXT. Para imagens, você pode alternar entre JPG, PNG e WebP. Ao reduzir um PDF, a cópia vira imagem e perde o texto pesquisável.'),
        ('Onde ficam os arquivos?', 'A conversão acontece neste aparelho. O conteúdo e o nome dos arquivos ficam no navegador durante o uso. Limpar remove a seleção e o resultado da página. As cópias baixadas continuam com você. Use arquivos de origem conhecida, pois a ferramenta não verifica vírus.')
    ],[
        ('Does the PDF preserve Word formatting?', 'The converter recognizes headings, bold, italics, underline, center and right alignment, manual page breaks and embedded JPG and PNG images. Text flows onto A4 pages in a standard font. Tables become paragraphs. Headers and footers are omitted. For an exact copy, export from the original editor.'),
        ('How do I convert PDF to Excel or CSV?', 'Choose a PDF with selectable text and up to 50 pages. Select Excel to save an XLSX file or CSV for imports. Spacing between text determines the columns. Select Check table to review the first rows. Scans need OCR.'),
        ('How do I convert Excel to PDF?', 'Open an XLSX, select PDF and enter the sheet number among visible tabs. The A4 PDF repeats the first row as a header. Check the preview. The tool uses saved values and omits charts, styles and hidden rows or columns. Save older XLS files as XLSX first.'),
        ('How do I convert CSV to Excel?', 'Choose a UTF-8 CSV file and check the separator. Automatic detection is the default. XLSX cells use text to preserve leading zeroes. You can also export XLSX to CSV or convert CSV to PDF.'),
        ('How do I convert a file on my phone?', 'In the file picker, open the folder where you saved the DOCX. If the photo library opens, look for the option to browse files. After converting, tap Download PDF and check your Downloads folder or Files app.'),
        ('Why won’t a .doc file open?', 'Open the older .doc file in your editor, use Save As and select Word Document (.docx). Renaming the file extension alone will not convert it.'),
        ('How do I convert a PDF to Word or an image?', 'Choose a PDF. Select Word (.docx) to edit its text. This extracts selectable text only, without layout. Scanned pages need optical character recognition (OCR). To save a page as JPG, PNG or WebP, select the format and enter the page number. To save all pages, select JPG or PNG in a ZIP file.'),
        ('How large can my files be?', 'PDFs, Word (DOCX), Excel (XLSX) and photos have a combined limit of 100 MB per conversion. CSV files can be up to 2 MB. TXT files can be up to 800 kB and 180,000 characters. Photos can be up to 32 megapixels. Each picture inside Word can be up to 32 MB. You may need to split long texts, large spreadsheets and PDFs with many pages.'),
        ('Can I combine photos or merge PDFs?', 'Yes. Select up to ten photos or ten PDFs, up to 100 MB in total. Use Move up to change the order. Each photo fills one page. Merging omits links and annotations. Keep originals of forms and signed documents.'),
        ('Which other formats can I use?', 'Convert UTF-8 TXT to PDF or Word, or save text from a DOCX or PDF as TXT. Convert images between JPG, PNG and WebP. Compressing a PDF turns pages into images and removes searchable text.'),
        ('Where are my files stored?', 'The files and their names stay in your browser during conversion. Clear removes the selection and result from this page. Your downloads stay on your device. Use trusted files as this tool does not check for viruses.')
    ])
    return (f'<section class="guide" id="word-pdf"><h2>{heading}</h2><ol>'
            + ''.join('<li>'+step+'</li>' for step in steps) + '</ol></section>'
            + '<section class="guide questions"><h2>'+t('Dúvidas sobre a conversão','Conversion questions')+'</h2>'
            + ''.join(f'<details>{option(q)}<p>{a}</p></details>' for q,a in questions)+'</section>')

def tool(k,form,guide):
    info=catalog[k][t('pt-BR','en')]
    cta,title,lead=(esc(info[field]) for field in ('action','title','lead'))
    headings={
        'viagem':('Dados da viagem','Trip details'), 'energia':('Aparelho e uso','Appliance and use'),
        'precos':('Os dois produtos','Both products'), 'conta':('Dados da conta','Bill details'),
        'idade':('Escolha as datas','Choose dates'), 'datas':('Conte os dias','Count days'),
        'qr':('Seu código','Your code'), 'porcentagem':('Faça a conta','Run the numbers'),
        'palavras':('Seu texto','Your text')
    }
    split=k=='conta'
    pdf=k in pdf_tasks.TASKS
    conv=k=='converter' or pdf
    actions=f'''<div class="action">{'' if split else '<button class="primary" id="go" type="submit">'+cta+'</button>'}<button class="clear" type="reset">{t("Limpar","Clear")}</button></div>'''
    example='' if conv or k in new_keys else f'<button class="line-link" type="button" id="example">{t("Usar exemplo","Try example")}</button>'
    top='' if conv or k in new_keys else f'<div class="task-head"><h2>{t(*headings[k])}</h2>{example}</div>'
    answer=f'''<section class="answer {k}" {"hidden" if conv else ""} aria-label="{t("Resultado","Result")}" tabindex="-1" id="answer">
    <div id="waiting"></div>
    <div id="output" aria-live="polite" aria-atomic="true"></div>
    <button type="button" class="outline" id="copy" hidden>{icon("copy")} {t("Copiar resultado","Copy result")}</button><small id="copied" role="status"></small></section>'''
    intro=introduction(k,title,lead,esc(info['privacy']))
    tips=pdf_tasks.guide(k,t,option) if pdf else word_guide() if conv else f'''<section class="guide"><h2>{guide[0]}</h2>{''.join('<p>'+text+'</p>' for text in guide[1:])}</section>'''
    links=pdf_tasks.related(k,t,url,catalog) if conv else ''
    panel=(f'<div id="work" class="suite-panel">{form}</div>' if k in new_keys else
           f'<form id="work" novalidate autocomplete="off" class="task">{top}{form}{actions}</form>{answer}')
    content=intro+f'''<noscript>{t("Ative o JavaScript para usar a ferramenta.","Enable JavaScript to use this tool.")}</noscript>
    <div class="workspace">{panel}</div>
    </section>{practice.render(k,t,url,catalog)}{tips}{links}{reason(k)}{portal_invite()}
    <section id="thanks" class="byline"><div><b>{t('Uma ferramenta de','A tool by')} Erick Lamperouge</b><p>{t("O uso é gratuito. Se quiser ajudar a manter o projeto, o apoio é voluntário.","Free to use. You can help keep this project going with a voluntary contribution.")}</p></div>
    {linksupport(t('Apoiar o projeto','Support this project'))}</section>
    '''
    page(k,content,info['searchTitle'],info['searchDescription'])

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
    modes=[
        ('word',t('Word em PDF','Word to PDF')),
        ('pdf',t('PDF em Word','PDF to Word')),
        ('image',t('Fotos em PDF','Photos to PDF')),
        ('excel',t('PDF em Excel','PDF to Excel')),
        ('more',t('Mais formatos','More formats'))
    ]
    buttons=''.join(f'<button type="button" data-mode="{key}" aria-pressed="false">{name}</button>' for key,name in modes)
    return f'''<div class="modes" role="group" aria-label="{t('Conversões rápidas','Quick conversions')}">{buttons}</div>
    <div id="other-formats" hidden><label for="route">{t("Qual conversão você quer fazer?","Which conversion do you need?")}</label>
    <select id="route"><option value="">{t("Escolher depois de abrir o arquivo","Choose after opening the file")}</option></select></div>
    <div id="prompt" aria-live="polite">
    <p id="file-tip">{t("Escolha um arquivo para começar.","Choose a file to get started.")}</p>
    <p id="file-limit" data-mb="100">{t("Até 100 MB por vez. Junte até dez fotos ou dez PDFs.","Up to 100 MB at a time. Combine up to ten photos or ten PDFs.")}</p></div>
    <div class="drop" id="drop"><label for="files" id="pick">
    <img src="/util/art/converter.svg" alt="" width="120" height="106">
    <strong>{icon('file')}<span>{t("Escolher arquivos","Choose files")}</span></strong><span>{t("ou arraste e solte aqui","or drag and drop here")}</span>
    <input type="file" id="files" accept=".pdf,application/pdf,image/png,image/jpeg,image/webp,.jpg,.jpeg,.png,.webp,.docx,.txt,text/plain,.csv,text/csv,.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" multiple aria-describedby="prompt formats"></label></div>
    <small class="hint" id="formats">{t("PDF, DOCX, XLSX, CSV, TXT, JPG, PNG e WebP","PDF, DOCX, XLSX, CSV, TXT, JPG, PNG and WebP")}</small>
    <div id="selection" aria-live="polite"></div>
    {select('format',t("O que você quer gerar?","What would you like to create?"),{'none':t("Escolha um arquivo primeiro","Choose a file first")},described_by="conversion description")}
    <p id="conversion" role="status" aria-atomic="true" hidden></p>
    <div id="options"></div><p id="description" class="hint"></p><p id="failure" role="alert" tabindex="-1"></p>
    <div class="under-drop"><p class="local">{icon("shield")} {t("O arquivo fica no seu aparelho","Files stay on your device")}</p>
    <button id="sample" type="button">{t("Testar com exemplo","Try a sample")}</button></div>'''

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
    page('apoie',introduction('apoie',title,lead)+f'''<div class="payment"><h2>Pix</h2>{parts[0]}<h2>{t("Criptomoedas","Cryptocurrencies")}</h2><p>{t("Confira a rede e o endereço na carteira. Cada QR Code contém só o endereço público. Nenhuma das opções pede senha ou chave privada.","Check the network and address in your wallet. Each QR code contains only the public address. No option requires your password or private key.")}</p>{''.join(parts[1:])}</div></section>''',title,lead)
for en in (0,1):
    source=t('Cidades brasileiras','Brazilian cities')+' · <a href="https://github.com/kelvins/municipios-brasileiros" rel="noreferrer">Kelvin S. do Prado</a>. '+t('Outras cidades','Other cities')+' · <a href="https://github.com/datasets/world-cities" rel="noreferrer">GeoNames / DataHub</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. '+t('Nomes e regiões normalizados para pesquisa.','Names and regions adapted for search.')
    if roads:
        source+=' '+t('Distâncias rodoviárias de maio de 2024, arredondadas a 200 m. A base usa a mesma estimativa na ida e na volta. Verifique o percurso atual.','May 2024 road estimates, rounded to 200 m. The source uses the same distance in both directions. Check the current route.')+' <a href="https://doi.org/10.5281/zenodo.11400243">Raphael Saldanha</a> · <a href="https://rfsaldanha.github.io/data-projects/brazil_road_distances.html">' + t('Método','Method') + '</a> · OSRM · <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>.'
        source+=' <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.' if roads=='cc-by-4.0' else ' <a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0 1.0</a>.'
    tool('viagem',trip(),t(['Como calcular a gasolina de uma viagem','Divida a distância pelo consumo em km/L e multiplique pelo preço do litro. Para 120 km, um carro que faz 12 km/L usa 10 litros. A R$ 6 por litro, são R$ 60, antes dos pedágios.','A velocidade média ajuda a estimar o tempo sem paradas. Para comparar custos, informe o consumo nas duas condições. O trânsito e a carga também podem alterar o gasto.',source],
    ['How to calculate fuel cost','Divide distance by fuel economy, then multiply by price per unit of fuel. A 120-mile trip at 30 mpg uses four gallons. At $4 per gallon, that costs $16 before tolls.','Average speed estimates driving time without stops. Comparing costs requires the fuel economy at both speeds. Traffic and vehicle load can also affect fuel use.',source]))
    tool('converter',converter(),None)
    for key in pdf_tasks.TASKS:
        tool(key,pdf_tasks.form(key,t,icon),None)
    tool('precos',prices(),t(['Preço por quantidade','Um pacote de 800 g por R$ 14 custa R$ 17,50 por kg. Já 1,2 kg por R$ 19 sai por cerca de R$ 15,83 por kg. Compare a mesma medida e considere quanto você realmente vai usar.','Em uma promoção leve 3 e pague 2, informe o valor que será pago pelos dois e indique três embalagens no kit. Não desconte o benefício duas vezes.'],['Compare like quantities','An 800 g pack at $14 costs $17.50 per kg. A 1.2 kg pack for $19 costs about $15.83 per kg. Consider how much you will actually use.','For a three-for-two offer, enter the price you actually pay for two and set the pack count to three. Apply the offer only once.']))
    tool('energia',energy(),t(['Volts, watts e consumo','V mede a tensão e W mede a potência. Um aparelho que consome 1.500 W por 20 minutos por dia usa 15 kWh em 30 dias, tanto em 127 V quanto em 220 V, se mantiver a mesma potência.','A potência pode variar no uso. Para uma geladeira ou ar-condicionado, prefira o consumo medido no período. O custo é o total de kWh multiplicado pela tarifa, sem cobranças fixas.'],['Volts, watts and energy','Volts measure voltage. Watts measure power. Using 1,500 W for 20 minutes a day for 30 days uses 15 kWh at either 120 or 230 V if the actual power stays the same.','Appliances may cycle on and off. For air conditioners or refrigerators, measured consumption is more reliable. Costs use your rate per kWh and exclude fixed charges.']))
    tool('conta',split(),t(['Como ficam os centavos?','Ao dividir R$ 100 entre três pessoas, uma paga R$ 33,34 e as outras pagam R$ 33,33 cada. A soma bate com a conta.','Para dividir por participação, use pesos. Em uma conta de R$ 80 com pesos 2, 1 e 1, as três pessoas pagam R$ 40, R$ 20 e R$ 20.'],['What about leftover cents?','For $100 split three ways, one person pays $33.34 and the other two pay $33.33 each. The shares always add up to the total.','For unequal shares on an $80 bill, weights of 2, 1 and 1 result in payments of $40, $20 and $20.']))
    for key,form,guide in extra_tools(t,field,pair,select,check):
        tool(key,form,guide)
    for key,form,guide in make_tools(t):
        tool(key,form,guide)
    for key,form,guide in studio.tools(t):
        tool(key,form,guide)
    tool('bingo',*bingo.game(t,room))
    tool('afinador',*tuner.panel(t))
    donate()
    for key in catalog:
        if not (out/paths[key][en]/'index.html').is_file():
            raise RuntimeError('Missing utility page for '+key)
if policy['indexing']:
    # Publication date of significant edits, independent of daily builds.
    changed=dict.fromkeys(['home',*catalog],'2026-12-20')
    changed.update(dict.fromkeys(['home','relogio','foto',*studio.MODULES],'2026-12-21'))
    changed.update(dict.fromkeys(['home','bingo'],'2026-12-22'))
    changed.update(dict.fromkeys(['home','converter','afinador',*pdf_tasks.TASKS],'2026-12-26'))
    changed.update(dict.fromkeys(catalog,'2026-12-27'))
    changed['bingo']='2027-01-01'
    def entry(k,i):
        last=f'<lastmod>{changed[k]}</lastmod>' if k in changed else ''
        return f'<url><loc>{origin}{url(k,i)}</loc>{last}</url>\n'
    (out/'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join(entry(k,i) for k in paths if k!='apoie' for i in (0,1))+'</urlset>\n')
print(f'Minuto Util | {len(paths)*2} pages | PT + EN | optional road data',roads)
