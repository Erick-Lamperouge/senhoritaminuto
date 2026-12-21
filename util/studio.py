"""PDF and image tools. All browser dependencies are served by this site."""
from pathlib import Path
import hashlib
import shutil
import urllib.request

MODULES = {'fundo':'recorte','editar':'paginas','heic':'imagens','organizar':'paginas','editor':'imagens','ocr':'leitura'}
WASM = {'heic','fundo','ocr'}
MODEL = 'https://github.com/danielgatis/rembg/releases/download/v0.0.0/u2netp.onnx'
FINGERPRINT = '309c8469258dda742793dce0ebea8e6dd393174f89934733ecc8b14c76f4ddd8'

def copy_studio(root,out):
    modules = root/'node_modules'
    dest = out/'lib'
    for source,names in [
        ('onnxruntime-web/dist',['ort.wasm.min.mjs','ort-wasm-simd-threaded.mjs','ort-wasm-simd-threaded.wasm']),
        ('heic-to/dist/csp',['heic-to.min.js']),
        ('tesseract.js/dist',['tesseract.min.js','worker.min.js']),
        ('tesseract.js-core',['tesseract-core-lstm.wasm.js']),
        *[(f'@tesseract.js-data/{lang}/4.0.0_best_int',[lang+'.traineddata.gz']) for lang in ('por','eng')]
    ]:
        for name in names:
            shutil.copyfile(modules/source/name,dest/name)
    # Never ask a visitor to contact a repository or model hosting service.
    cache = modules/'.cache/u2netp.onnx'
    if not cache.exists() or hashlib.sha256(cache.read_bytes()).hexdigest()!=FINGERPRINT:
        cache.parent.mkdir(exist_ok=True)
        for url in (MODEL,'https://huggingface.co/nfa04/u2netp-onnx/resolve/main/u2netp.onnx'):
            try:
                with urllib.request.urlopen(url,timeout=50) as stream:
                    data=stream.read(4600000)
                if hashlib.sha256(data).hexdigest()==FINGERPRINT:
                    cache.write_bytes(data)
                    break
            except OSError:
                continue
        else:
            raise RuntimeError('Could not verify the U2NetP model')
    shutil.copyfile(cache,dest/'u2netp.onnx')
    notes=['U²-Net (U2NetP) by Xuebin Qin, Zichen Zhang, Chenyang Huang, Masood Dehghan, Osmar Zaiane and Martin Jagersand. Apache 2.0. https://github.com/xuebinqin/U-2-Net\nONNX model published by rembg at '+MODEL,
           'Tesseract.js 7.0.0, Tesseract.js-core 6.1.2 and tessdata_fast (por, eng). https://github.com/naptha/tesseract.js and https://github.com/tesseract-ocr/tessdata_fast',
           (modules/'tesseract.js/LICENSE.md').read_text(),(modules/'tesseract.js-core/LICENSE').read_text(),
           'ONNX Runtime Web 1.22.0. Copyright (c) Microsoft Corporation. All rights reserved.\nhttps://github.com/microsoft/onnxruntime/tree/v1.22.0\n'+(Path(__file__).parent/'onnx-license.txt').read_text(),
           'heic-to 1.6.7 (unmodified CSP module). Source and build instructions at https://www.npmjs.com/package/heic-to/v/1.6.7 and https://github.com/hoppergee/heic-to\nlibheif: https://github.com/strukturag/libheif',
           (modules/'heic-to/LICENSE').read_text()]
    (dest/'studio-licenses.txt').write_text('\n\n'.join(notes))

# Two steps in Help, followed by the privacy notice.
HELP = {
 'fundo': (('Escolha a foto e toque em Remover fundo. A primeira vez pode levar um pouco.','Choose a photo and press Remove background. The first run may take a moment.'),
           ('Passe Apagar ou Recuperar nas bordas. O xadrez mostra a parte transparente do PNG.','Brush the edges with Erase or Restore. The checkerboard shows the transparent parts of the PNG.'),
           ('O site fornece o modelo de recorte. A imagem é processada no aparelho.','This site supplies the cutout model. Your device processes the photo.')),
 'editar': (('Escolha a página e a ferramenta. Para escrever, digite e toque no local desejado.','Pick a page and a tool. Type text first, then tap where it should go.'),
            ('Use Desfazer para corrigir o último traço. Confira a cópia antes de compartilhar.','Use Undo to remove the last change. Check your copy before you share it.'),
            ('O documento e as anotações ficam nesta aba. Guarde a cópia antes de fechar.','The document and notes stay in this tab. Save a copy before closing it.')),
 'heic': (('Escolha uma foto HEIC ou HEIF do aparelho.','Choose a HEIC or HEIF photo on your device.'),
          ('Confira a prévia, escolha o formato e salve. Em fotos animadas, só a imagem principal é usada.','Check the preview, pick a format and save. Only the main still image is used for live photos.'),
          ('A conversão acontece no navegador, sem enviar a foto.','The browser converts the photo without uploading it.')),
 'organizar': (('Toque numa miniatura para escolher a página.','Tap a thumbnail to select the page.'),
               ('Mude a posição, gire ou remova. Salve a página selecionada ou todas as que ficaram.','Move, rotate or remove it. Save the selected page or all remaining pages.'),
               ('As miniaturas e a nova cópia são criadas no aparelho.','Previews and the new copy are made on this device.')),
 'editor': (('Escolha a proporção. Arraste a foto para mudar o enquadramento.','Pick an aspect ratio. Drag the photo to change the framing.'),
            ('Ajuste a luz e as cores. Confira o resultado e salve uma cópia.','Adjust the light and colors. Check the result and save a copy.'),
            ('A foto e os ajustes ficam no seu navegador.','The photo and your edits stay in your browser.')),
 'ocr': (('Abra a foto ou o documento. Selecione o idioma do texto.','Open the photo or document and select the language of the text.'),
         ('Toque em Ler texto. Corrija o que precisar antes de copiar ou baixar.','Press Read text. Check for mistakes before copying or downloading.'),
         ('O navegador baixa os dados do idioma deste site. O conteúdo é lido no seu aparelho.','The browser gets the language data from this site. The document is read on your device.'))
}

def tools(t):
    def button(id,pt,en,primary=False):
        return f'<button type="button" id="{id}" class="{"primary" if primary else ""}">{t(pt,en)}</button>'
    def select(id,pt,en,options):
        opts=''.join(f'<option value="{k}">{t(a,b)}</option>' for k,a,b in options)
        return f'<label>{t(pt,en)}<select id="{id}">{opts}</select></label>'
    def slider(id,pt,en,lo,hi,value):
        return f'<label class="slide">{t(pt,en)} <output for="{id}" id="{id}-value">{value}%</output><input type="range" min="{lo}" max="{hi}" id="{id}" value="{value}"></label>'
    def shell(k,label,accept,hint,controls,how,save):
        if k in WASM:
            how.append('<a href="/util/lib/studio-licenses.txt">'+t('Créditos e licenças','Credits and licenses')+'</a>')
        return k,f'''<label class="drop-zone" id="picker"><span class="primary">{label}</span><span class="hint">{hint}</span>
          <input type="file" id="local-file" accept="{accept}"></label>
        <p role="status" id="status"></p><p class="problem" role="alert" id="problem"></p>
        <div id="studio" hidden><div class="file-bar"><b id="filename"></b>{button('discard','Trocar arquivo','Change file')}</div>
        {controls}<div class="run-row">{save}</div>
        <div class="result-box" id="ready" hidden><a download class="primary" id="download"></a></div></div>''',how
    image='image/jpeg,image/png,image/webp'
    pdf='application/pdf,.pdf'
    photo=t('Escolher foto','Choose photo')
    pdfbutton=t('Escolher PDF','Choose PDF')
    view=f'<div class="board"><canvas id="view" aria-label="{t("Prévia","Preview")}"></canvas></div>'
    fmt=select('format','Salvar como','Save as',[('jpeg','JPG','JPG'),('png','PNG','PNG')])
    quality=slider('quality','Qualidade do JPG','JPG quality',35,100,92)
    save=button('save','Preparar imagem','Prepare image',True)
    yield shell('heic',photo,'.heic,.heif,image/heic,image/heif','HEIC · HEIF',
       f'''{view}<p id="dimensions"></p><div class="duo">{fmt}{quality}</div>''',
       t(['Qual formato escolher?','O JPG costuma ser menor e abre em muitos aparelhos. Experimente 92% de qualidade. Se precisar de transparência, escolha PNG.','A cópia guarda a imagem principal. O movimento da Live Photo e os dados de localização da câmera ficam de fora.'],
         ['Which format should I choose?','JPG usually makes a smaller file and works on most devices. Try 92% quality. Use PNG to keep transparency.','The copy keeps the main still image. It leaves out Live Photo motion and camera location data.']),save)
    yield shell('editor',photo,image,'JPG · PNG · WebP',
       f'''<div class="duo">{select('ratio','Recorte','Crop',[('0','Original','Original'),('1','Quadrado 1 × 1','Square 1 × 1'),('0.8','Retrato 4 × 5','Portrait 4 × 5'),('0.5625','Story 9 × 16','Story 9 × 16'),('1.77777778','Paisagem 16 × 9','Landscape 16 × 9')])}
       {slider('zoom','Aproximar','Zoom',100,400,100)}</div>{view}
       <p id="dimensions"></p><div class="chips">{button('spin','↻ Girar','↻ Rotate')}{button('flip','Espelhar','Flip')}{button('neutral','Restaurar','Reset')}</div>
       <details><summary>{t('Posição do recorte','Crop position')}</summary><div class="duo">{slider('panx','Horizontal','Horizontal',0,100,50)}{slider('pany','Vertical','Vertical',0,100,50)}</div></details>
       <div class="tune">{slider('light','Brilho','Brightness',0,200,100)}{slider('contrast','Contraste','Contrast',0,200,100)}{slider('color','Saturação','Saturation',0,200,100)}</div>
       <div class="duo">{fmt}{quality}</div>''',
       t(['Um recorte para cada ocasião','Para foto de perfil, escolha Quadrado e arraste o rosto para o centro. Para uma tela de celular, experimente Story.','Para deixar em preto e branco, leve a saturação até zero. Restaurar devolve a foto ao começo.'],
         ['A crop for every occasion','For a profile picture, pick Square and drag the face into the center. For a phone screen, try Story.','For black and white, set saturation to zero. Reset takes the photo back to the start.']),save)
    yield shell('fundo',photo,image,'JPG · PNG · WebP',
       f'''<div class="run-row">{button('auto','Remover fundo','Remove background',True)}{button('original','Restaurar tudo','Reset all')}</div>
       {view}<p id="dimensions"></p>
       <div class="duo">{select('brush','Pincel','Brush',[('erase','Apagar','Erase'),('restore','Recuperar','Restore'),('pick','Apagar cor vizinha','Remove adjacent color')])}
       {slider('size','Tamanho','Size',1,30,5)}{slider('threshold','Ajustar borda','Edge trim',5,95,50)}{slider('tolerance','Tolerância de cor','Color tolerance',1,80,15)}</div>
       <div class="run-row">{button('undo','Desfazer pincel','Undo brush')}<label>{t('Fundo','Background')}<select id="fill"><option value="none">{t('Transparente','Transparent')}</option><option value="white">{t('Branco','White')}</option><option value="paint">{t('Outra cor','Custom color')}</option></select></label>
       <label hidden>{t('Cor','Color')}<input type="color" id="paper" value="#a9eddb"></label></div>''',
       t(['Como acertar o recorte','Use uma foto com um assunto bem definido. A primeira remoção baixa o modelo de recorte deste site. Cabelos, vidros e sombras podem exigir retoques.','Use Recuperar para trazer de volta uma parte que sumiu. Em fotos de produto com fundo liso, escolha Apagar cor vizinha e toque no fundo. O xadrez mostra onde ficou transparente.'],
         ['How to get clean edges','Choose a photo with one clear subject. The first run downloads the model from this site. Hair, glass and shadows may need touch-ups.','Restore brings back missing areas. For product shots with a plain backdrop, pick Remove adjacent color and tap the background. The checkerboard shows transparency.']),button('save','Preparar PNG','Prepare PNG',True))

    yield shell('organizar',pdfbutton,pdf,t('PDF · até 300 páginas','PDF · up to 300 pages'),
       f'''<p id="selection"></p><div id="sheets"></div>
       <div class="chips">{button('earlier','← Antes','← Earlier')}{button('later','Depois →','Later →')}{button('rotate','↻ Girar','↻ Rotate')}{button('remove','Excluir','Remove')}{button('undo','Desfazer','Undo')}</div>
       <div class="run-row"><label>{t('Levar para a posição','Move to position')}<input type="number" id="position" min="1" step="1"></label>{button('move','Mover','Move')}</div>''',
       t(['Como trocar a ordem das folhas','O número na miniatura é o da página no original. Para colocar a última na frente, selecione-a, digite 1 no campo de posição e toque em Mover.','Confira o arquivo novo. Formulários, marcadores, links internos e assinaturas digitais podem perder a validade ou não ser preservados.'],
         ['How to rearrange sheets','The number on the thumbnail refers to the original page. To put the last page first, select it, enter 1 as its position and press Move.','Check your copy. Form fields, bookmarks, internal links and digital signatures may be lost or invalidated.']),
       button('single','Só esta página','Just this page')+button('save','Preparar PDF','Prepare PDF',True))
    yield shell('editar',pdfbutton,pdf,t('PDF · até 100 páginas','PDF · up to 100 pages'),
       f'''<div class="run-row">{button('prev','← Anterior','← Previous')}<span id="folio"></span>{button('next','Próxima →','Next →')}</div>
       <div class="duo">{select('pen','Ferramenta','Tool',[('text','Texto','Text'),('pen','Caneta ou assinatura','Pen or signature'),('highlight','Marca-texto','Highlighter'),('watermark','Marca d’água em todas','Watermark on all pages')])}
       <label>{t('Texto','Text')}<input type="text" id="words" maxlength="150"></label></div>
       <div class="run-row"><label>{t('Cor','Color')}<input id="ink" type="color" value="#143766"></label>
       {select('weight','Tamanho','Size',[('1','Médio','Medium'),('0.65','Pequeno','Small'),('1.6','Grande','Large'),('2.5','Extra grande','Extra large')])}
       {button('undo','Desfazer','Undo')}</div><p id="how"></p>
       <div class="board"><canvas id="view" aria-label="{t('Página','Page')}"></canvas><canvas id="marks" aria-label="{t('Área de anotação','Annotation area')}"></canvas></div>
       <p>{t('O texto novo fica por cima do original. Uma assinatura desenhada é apenas uma imagem.','New text sits above the original. A drawn signature is only an image.')}</p>''',
       t(['Como preencher e marcar um PDF','Digite e toque na folha onde o texto deve começar. Arraste antes de soltar para acertar a posição. Para destacar ou assinar à mão, escolha a ferramenta e passe o dedo na página.','O editor adiciona uma camada à página. Não o use para esconder dados pessoais. Confira a cópia e guarde o original, especialmente com assinaturas ou formulários.'],
         ['How to write on a PDF','Type and tap the page where your text should begin. Drag before releasing to fine-tune its position. To highlight or sign by hand, select the tool and draw on the page.','The editor adds a new layer. Do not use it to hide sensitive information. Check the copy and keep the original, especially for signed documents or forms.']),
       button('save','Preparar PDF','Prepare PDF',True))
    languages=[('por','Português','Portuguese'),('eng','Inglês','English')]
    if t(False,True):languages.reverse()
    yield shell('ocr',t('Escolher imagem ou PDF','Choose image or PDF'),image+','+pdf,'JPG · PNG · WebP · PDF',
       f'''<div class="duo">{select('language','Idioma do texto','Text language',languages)}<label hidden>{t('Páginas','Pages')}<input type="text" id="range" placeholder="1, 3-5"></label></div>
       <p id="pages"></p><div class="run-row">{button('read','Ler texto','Read text',True)}</div>
       <label hidden>{t('Revise o texto','Review the text')}<textarea id="transcript" rows="9" spellcheck="true"></textarea></label><p role="status" id="copied-note"></p>''',
       t(['Como conseguir uma leitura melhor','Escolha o idioma impresso. Fotografe de frente, com boa luz. Para um PDF, leia até dez páginas por vez. Por exemplo, 1, 3-5 lê as páginas 1, 3, 4 e 5.','A leitura automática (OCR) pode trocar letras e números, principalmente em manuscritos. Confira os detalhes. A primeira leitura baixa os recursos do idioma para o navegador.'],
         ['How to improve recognition','Select the printed language. Take the photo straight on in good light. Read up to ten PDF pages at a time. For example, 1, 3-5 reads pages 1, 3, 4 and 5.','Optical character recognition (OCR) can miss letters and digits, especially in handwriting. Check the details. The first run downloads the language resources to your browser.']),
       button('copy-ocr','Copiar texto','Copy text')+button('save','Preparar TXT','Prepare TXT'))
