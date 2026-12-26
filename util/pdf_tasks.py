"""Dedicated, bilingual entry points to the on-device PDF engine."""
from html import escape as esc

TASKS = ('wordpdf', 'juntarpdf', 'comprimirpdf', 'pdfword', 'jpgpdf', 'pdfjpg', 'comprimirimagem')

HELP = {
    'pdfword': (
        ('Abra um PDF e tente selecionar uma frase. Se conseguir, escolha o arquivo acima. Se a página for uma foto, use Imagem para texto.',
         'Try selecting a sentence in the PDF. If you can, choose the file above. For a scanned picture, use Image to text.'),
        ('Toque em Converter PDF em Word. Confira o começo do texto e baixe o DOCX para editar.',
         'Select Convert PDF to Word. Check the beginning of the text, then download the DOCX to edit it.'),
        ('A cópia traz o texto em parágrafos simples. Revise acentos, colunas e quebras de linha. O original fica no seu aparelho.',
         'The new copy uses plain paragraphs. Check special characters, columns and line breaks. The original stays on your device.')),
    'jpgpdf': (
        ('Escolha uma ou mais fotos. Para anexar frente e verso de uma folha, comece pela foto da frente.',
         'Choose one or more pictures. For a two-sided sheet of paper, start with the picture of the front.'),
        ('Use Adicionar foto para incluir outra imagem. Mude a ordem com Subir e Descer e toque em Converter JPG em PDF.',
         'Use Add photo to include another image. Reorder the pictures with Move up and Move down, then select Convert JPG to PDF.'),
        ('Confira as páginas na prévia antes de baixar. A conversão acontece no seu aparelho e mantém as fotos originais.',
         'Preview the pages before downloading. The conversion runs on your device and leaves your original photos intact.')),
    'pdfjpg': (
        ('Escolha o PDF e conte as páginas a partir da primeira folha, incluindo a capa.',
         'Choose the PDF and count from the very first page, including the cover.'),
        ('Digite o número da página ou escolha Todas as páginas para receber as imagens juntas em um ZIP.',
         'Enter the page number or select All pages to download the images together as a ZIP file.'),
        ('Toque em Converter PDF em JPG e baixe o resultado. A conversão é feita no aparelho. Confira o que aparece na imagem antes de compartilhar.',
         'Select Convert PDF to JPG and download the result. Conversion happens on your device. Check what is visible before sharing.')),
    'comprimirimagem': (
        ('Escolha uma foto JPG, PNG ou WebP. Veja o tamanho do arquivo ao lado do nome.',
         'Choose a JPG, PNG or WebP photo. Check the original file size next to its name.'),
        ('Se um formulário pede até 200 kB, escolha esse limite. Para outro valor, selecione Personalizado e digite o limite em kB.',
         'If a form asks for a file under 200 kB, choose that limit. For another size, select Custom and enter the limit in kB.'),
        ('Toque em Comprimir imagem. Compare o tamanho e confira a nitidez antes de baixar a cópia JPG. A foto original fica no aparelho.',
         'Select Compress image. Compare the sizes and check the picture before saving the JPG copy. Your original stays on your device.')),
    'wordpdf': (
        ('Escolha um documento do Word no formato DOCX. Se você tiver um arquivo DOC antigo, abra no editor e salve uma cópia em DOCX.',
         'Choose a Word document in DOCX format. For an older DOC file, open it in your editor and save a copy as a DOCX.'),
        ('Toque em Converter Word em PDF. Confira as quebras de página em Ver prévia e toque em Baixar PDF.',
         'Select Convert Word to PDF. Check the page breaks in Preview, then select Download PDF.'),
        ('Seu navegador lê o Word e cria o PDF no aparelho. O conteúdo e o nome do documento ficam com você.',
         'Your browser reads the Word file and creates the PDF locally. Your document’s contents and name stay on your device.')),
    'juntarpdf': (
        ('Escolha de dois a dez PDFs. Pode selecionar vários juntos ou adicionar um por vez. Use Subir e Descer para mudar a ordem.',
         'Choose two to ten PDFs together or add one at a time. Use Move up and Move down to change the order.'),
        ('Toque em Juntar PDFs. Use a prévia para conferir o início de cada documento e baixe a cópia final.',
         'Select Merge PDFs. Use the preview to check where each document starts, then download the combined file.'),
        ('A lista, os nomes e o conteúdo dos PDFs ficam no aparelho. Retirar um item da lista mantém o original na sua pasta.',
         'Your list, filenames and PDF contents stay on this device. Removing an item from the list leaves the original in your folder.')),
    'comprimirpdf': (
        ('Escolha um PDF com fotos ou páginas digitalizadas. Comece pela compressão equilibrada para preservar mais detalhes.',
         'Choose a PDF with photos or scans. Start with Balanced compression to preserve more detail.'),
        ('Toque em Comprimir PDF e compare os tamanhos. Abra a prévia e confira letras pequenas antes de salvar a cópia.',
         'Select Compress PDF and compare the file sizes. Open the preview to check small print before saving the new copy.'),
        ('Seu aparelho transforma as páginas em imagens. O arquivo original e a cópia ficam com você.',
         'Your device turns pages into images. The original file and the compressed copy stay with you.'))
}

def form(k, t, icon):
    word = k == 'wordpdf'
    multi = k in ('juntarpdf','jpgpdf')
    accept = '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document' if word else '.pdf,application/pdf'
    if k in ('jpgpdf','comprimirimagem'):
        accept = '.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp'
    button, limit, note = {
        'pdfword': (
            t('Escolher PDF','Choose PDF'),
            t('Um PDF com texto · Até 100 MB e 200 páginas','One text PDF · Up to 100 MB and 200 pages'),
            t('O Word recebe o texto selecionável em parágrafos simples. Fotos, tabelas e o desenho da página ficam de fora. Limite de 140 mil caracteres.',
              'The Word file contains selectable text in plain paragraphs. Pictures, table layout and page design are omitted. Up to 140,000 characters.')),
        'jpgpdf': (
            t('Escolher fotos','Choose photos'),
            t('De 1 a 10 imagens · Até 100 MB no total','1 to 10 images · Up to 100 MB total'),
            t('JPG, PNG ou WebP de até 32 megapixels por foto. Cada imagem ocupa uma folha A4, em pé ou deitada. Áreas transparentes ficam brancas.',
              'JPG, PNG or WebP up to 32 megapixels each. Each picture gets a portrait or landscape A4 page. Transparent areas turn white.')),
        'pdfjpg': (
            t('Escolher PDF','Choose PDF'),
            t('Um PDF de até 100 MB','One PDF up to 100 MB'),
            t('Salve uma página como JPG ou todas em um ZIP de até 50 páginas e 45 MB. Anotações e campos preenchidos podem ficar de fora.',
              'Save one page as a JPG or all pages in a ZIP, up to 50 pages and 45 MB. Annotations and filled form fields may be omitted.')),
        'comprimirimagem': (
            t('Escolher imagem','Choose image'),
            t('JPG, PNG ou WebP · Até 100 MB e 32 megapixels','JPG, PNG or WebP · Up to 100 MB and 32 megapixels'),
            t('A cópia é uma foto JPG. Ela pode perder detalhes e ficar menor em largura e altura. O fundo transparente fica branco.',
              'The new copy is a JPG. It may lose detail or have smaller dimensions. Transparent areas turn white.')),
        'wordpdf': (
            t('Escolher documento do Word', 'Choose a Word document'),
            t('Um arquivo DOCX de até 100 MB', 'One DOCX up to 100 MB'),
            t('O PDF usa páginas A4. A posição do texto pode mudar e cabeçalhos e rodapés ficam de fora.',
              'The PDF uses A4 pages. Text can shift and headers and footers are omitted.')),
        'juntarpdf':(
            t('Escolher PDFs', 'Choose PDFs'),
            t('De 2 a 10 PDFs · Até 100 MB e 250 páginas no total', '2 to 10 PDFs · Up to 100 MB and 250 pages in total'),
            t('Adicione um por vez ou escolha vários juntos. Você pode mudar a ordem antes de juntar.',
              'Add one at a time or select several together. You can rearrange the files before merging.')),
        'comprimirpdf':(
            t('Escolher PDF', 'Choose PDF'),
            t('Um PDF de até 100 MB e 50 páginas', 'One PDF up to 100 MB and 50 pages'),
            t('A cópia vira um PDF de imagens. Ela perde a busca por texto, links, campos e assinaturas. Guarde o original.',
              'The new PDF contains images only. Searchable text, links, form fields and signatures are lost. Keep the original.'))
    }[k]
    options = ''
    if k == 'comprimirpdf':
        options = f'''<div class="field"><label for="level">{t("Nível de compressão","Compression level")}</label>
        <select id="level"><option value="balanced">{t("Equilibrada · Mais detalhes","Balanced · More detail")}</option>
        <option value="strong">{t("Maior redução · Arquivo menor","Stronger · Smaller file")}</option></select></div>'''
    elif k == 'pdfjpg':
        options = f'''<div class="field"><label for="pages">{t("Quais páginas?","Which pages?")}</label>
        <select id="pages"><option value="one">{t("Uma página · JPG","One page · JPG")}</option>
        <option value="all">{t("Todas as páginas · ZIP","All pages · ZIP")}</option></select></div>
        <div class="field" id="page-field"><label for="page-number">{t("Número da página","Page number")}</label>
        <input id="page-number" type="number" min="1" step="1" inputmode="numeric" value="1"></div>'''
    elif k == 'comprimirimagem':
        options = f'''<div class="field"><label for="size-goal">{t("Tamanho desejado","Size target")}</label>
        <select id="size-goal"><option value="auto">{t("Automático","Automatic")}</option>
        {''.join(f'<option value="{kb}">{t("Até","Up to")} {kb} kB</option>' for kb in (100,200,500,1000))}
        <option value="custom">{t("Personalizado","Custom")}</option></select></div>
        <div class="field" id="kb-field" hidden><label for="goal-kb">{t("Limite em kB (20 a 10.000)","Limit in kB (20 to 10,000)")}</label>
        <input id="goal-kb" type="number" min="20" max="10000" inputmode="numeric" value="300"></div>'''
    sample = f'<button type="button" id="sample">{t("Testar com exemplo","Try a sample")}</button>' if word else ''
    return f'''<div id="prompt"><p id="file-tip">{limit}</p></div>
    <div class="drop" id="drop">
      <label for="files" id="pick">
        <img src="/util/art/converter.svg" alt="" width="120" height="106">
        <strong>{icon("file")}<span>{button}</span></strong>
        <span>{t("ou arraste e solte aqui","or drag and drop here")}</span>
        <input id="files" type="file" accept="{accept}" {'multiple' if multi else ''} aria-describedby="file-tip pdf-note">
      </label>
    </div>
    <p id="pdf-note" class="hint">{note}</p>
    <div id="selection" aria-live="polite"></div>
    {options}<p id="failure" role="alert" tabindex="-1"></p>
    <p id="progress" role="status" hidden></p>
    <div class="under-drop"><p class="local">{icon("shield")}{t("Tudo é feito no seu aparelho","Processed on your device")}</p>{sample}</div>'''

def guide(k, t, option):
    title, steps, answers = {
        'pdfword': (
            t('Como passar o texto do PDF para o Word','How to make PDF text editable in Word'),
            [t(*step) for step in HELP['pdfword']],
            [(t('Consigo editar um PDF digitalizado?', 'Can I edit a scanned PDF?'),
              t('Uma digitalização pode ser apenas uma foto. Use a ferramenta PDF em JPG para salvar a página e abra a foto em Imagem para texto. Revise as palavras reconhecidas antes de colar no Word.',
                'A scan may contain only pictures. Save the page with PDF to JPG, then open it in Image to text. Check the recognized words before pasting them into Word.')),
             (t('Por que parte do texto sumiu?', 'Why is some text missing?'),
              t('Algumas páginas misturam texto com fotos de documentos. Só as palavras selecionáveis podem entrar no DOCX. Compare os dois arquivos antes de usar a cópia.',
                'Some pages combine real text with pictures of documents. Only selectable words can be copied to the DOCX. Compare both files before using the copy.'))]),
        'jpgpdf': (
            t('Como juntar fotos em um PDF','How to combine photos in a PDF'),
            [t(*step) for step in HELP['jpgpdf']],
            [(t('A foto vai sair cortada?', 'Will the picture be cropped?'),
              t('A folha acompanha a orientação da imagem. O conversor mantém a proporção e deixa uma margem para impressão.',
                'The page follows the orientation of the image. The converter keeps its proportions and adds space around the edges for printing.')),
             (t('Como juntar mais de dez fotos?', 'How can I combine more than ten photos?'),
              t('Faça um PDF para cada grupo de até dez fotos. Depois use Juntar PDF para colocar os grupos em um só documento.',
                'Make a PDF for each set of up to ten photos. Use Merge PDF to join the sets into a single file.'))]),
        'pdfjpg': (
            t('Como salvar uma página do PDF como foto','How to save a PDF page as a picture'),
            [t(*step) for step in HELP['pdfjpg']],
            [(t('Onde estão as fotos do ZIP?', 'Where are the pictures in the ZIP?'),
              t('Abra a pasta de downloads e escolha o ZIP. Use Extrair para ver os arquivos numerados. A primeira página se chama page-001.jpg.',
                'Open the ZIP in your downloads folder and extract it to see the numbered pictures. The first one is called page-001.jpg.')),
             (t('Quero só uma foto que está dentro da página. Como faço?', 'Can I save just one photo from a page?'),
              t('O JPG mostra a página inteira. Abra o resultado no Editor de fotos e recorte a área que deseja guardar.',
                'The JPG shows the whole page. Open it in the Photo editor and crop it to the area you want.'))]),
        'comprimirimagem': (
            t('Como diminuir uma foto para um formulário','How to reduce a photo for an online form'),
            [t(*step) for step in HELP['comprimirimagem']],
            [(t('Qual valor uso se o limite for 1 MB?', 'Which setting should I use for 1 MB?'),
              t('Escolha até 1000 kB. Se o site exigir menos de 1 MB, selecione Personalizado e informe 990 kB para deixar uma folga.',
                'Choose up to 1000 kB. If the site requires less than 1 MB, select Custom and enter 990 kB to leave some room.')),
             (t('Como preservar letras pequenas?', 'How do I keep small print readable?'),
              t('Escolha o maior limite permitido e confira o arquivo em tamanho real. Se as letras estiverem borradas, recomece com a foto original.',
                'Use the largest size the form accepts and check the result at full size. If the letters look blurry, start over with the original photo.'))]),
        'wordpdf': (
            t('Como converter um documento do Word em PDF', 'How to turn a Word document into a PDF'),
            [t('Abra o DOCX na pasta de arquivos do celular ou arraste o documento para a área acima.',
               'Choose a DOCX from your phone’s file manager or drag the document into the box above.'),
             t('Toque em Converter Word em PDF. O original fica na mesma pasta, sem alterações.',
               'Select Convert Word to PDF. The original stays in its folder unchanged.'),
             t('Confira a primeira e a última página em Ver prévia. Se estiver tudo certo, toque em Baixar PDF.',
               'Check the first and last pages in Preview. If everything looks right, select Download PDF.')],
            [(t('Como conferir um currículo antes de enviar?', 'What should I check before sending a résumé?'),
              t('Veja se o telefone e o e-mail aparecem e se o texto coube nas páginas previstas. Se os contatos ficavam no cabeçalho, mova-os para o corpo do documento e converta de novo.',
                'Make sure your phone number and email are visible and check the page count. If your contact details were in a header, move them into the document body and convert again.')),
             (t('Por que a formatação mudou?', 'Why does the layout look different?'),
              t('O conversor recria o texto e as imagens em A4. Fontes, tabelas e quebras podem mudar. Quando o arquivo precisar ficar idêntico, exporte o PDF pelo editor em que o documento foi feito.',
                'The converter rebuilds the text and images on A4 pages. Fonts, tables and page breaks may change. For an exact layout, export a PDF from the original editor.')),
             (t('Posso usar um arquivo DOC?', 'Can I use a DOC file?'),
              t('Abra o DOC no Word ou em outro editor e use Salvar como para criar um DOCX. Mudar apenas o final do nome do arquivo não converte o documento.',
                'Open the DOC in Word or another editor and use Save As to create a DOCX. Renaming the extension alone will not convert it.'))]),
        'juntarpdf': (
            t('Como juntar vários PDFs em um só', 'How to combine PDFs into one file'),
            [t('Adicione os documentos. Se você digitalizou uma ficha e os comprovantes, por exemplo, coloque a ficha primeiro.',
               'Add the documents. For example, start with a scanned application, then add the supporting documents.'),
             t('Confira a lista numerada. Use Subir e Descer para mudar a posição de um arquivo inteiro ou Retirar para excluir um item da lista.',
               'Check the numbered list. Use Move up or Move down to reposition a whole file, or Remove to take it off the list.'),
             t('Toque em Juntar PDFs, confira a prévia e baixe o arquivo único.',
               'Select Merge PDFs, check the preview and download the combined file.')],
            [(t('Posso juntar PDFs pelo celular?', 'Can I merge PDFs on my phone?'),
              t('Sim. Se o celular só deixar selecionar um arquivo, toque em Adicionar PDF para incluir o próximo. A lista mantém os documentos que você já escolheu.',
                'Yes. If your phone only lets you select one file, tap Add PDF to choose the next one. Your earlier selections stay in the list.')),
             (t('O que acontece com links, assinaturas e formulários?', 'What happens to links, signatures and forms?'),
              t('O novo PDF mantém a ordem das páginas. Links e comentários ficam de fora. O conversor pode recusar PDFs com formulários ou assinaturas. Para documentos assinados, envie os originais separadamente.',
                'The new PDF keeps your page order. Links and comments are omitted. Files with forms or signatures may be rejected. Send signed originals separately.')),
             (t('Como mudar a ordem de páginas dentro de um PDF?', 'How can I move a single page?'),
              t('Use Organizar PDF antes de juntar os documentos. Aqui, as páginas de cada arquivo ficam juntas e mantêm a ordem original.',
                'Use Organize PDF before merging. Here the pages of each file stay together in their original order.'))]),
        'comprimirpdf': (
            t('Como diminuir o tamanho de um PDF', 'How to reduce PDF file size'),
            [t('Escolha um PDF digitalizado ou com fotos. Se precisar preservar assinaturas ou texto selecionável, use o original.',
               'Choose a scanned PDF or one with photos. Keep the original if you need signatures or selectable text.'),
             t('Comece pela opção Equilibrada. Toque em Comprimir PDF e compare o tamanho da cópia com o limite do seu e-mail ou formulário.',
               'Start with Balanced. Select Compress PDF and compare the new size with the limit on your email or upload form.'),
             t('Se ainda estiver grande, escolha Maior redução e comprima outra vez. Use a prévia para conferir datas, números e letras pequenas.',
               'If the file is still too large, choose Stronger and compress again. Preview dates, numbers and fine print for legibility.')],
            [(t('Dá para reduzir um PDF para 2 MB?', 'Can I shrink a PDF to 2 MB?'),
              t('Depende das imagens e do número de páginas. Compare o resultado com o limite. Se precisar dividir o PDF, abra Converter Arquivos e escolha Extrair páginas.',
                'This depends on the images and page count. Check the result against your limit. To split a PDF, open Convert Files and choose Extract pages.')),
             (t('Por que o tamanho não diminuiu?', 'Why didn’t my PDF get smaller?'),
              t('PDFs feitos de texto costumam ser leves. Transformar cada página em imagem pode até aumentar o tamanho. Nesse caso, a ferramenta avisa e você pode manter o arquivo original.',
                'Text PDFs are often small. Turning every page into an image can make them larger. In that case the tool lets you know so you can keep your original.')),
             (t('Qual opção preserva mais detalhes?', 'Which setting preserves more detail?'),
              t('Equilibrada é melhor para letras miúdas e fotos. Maior redução diminui a resolução e pode borrar detalhes. Confira a cópia antes de enviá-la.',
                'Balanced is better for small text and photos. Stronger lowers the resolution and may blur details. Review the copy before sending it.'))])
    }[k]
    return (f'<section class="guide pdf-guide"><h2>{title}</h2><ol>'+
            ''.join(f'<li>{esc(step)}</li>' for step in steps)+'</ol>'+
            ''.join(f'<details>{option(q)}<p>{esc(a)}</p></details>' for q,a in answers)+'</section>')

def related(k, t, url, catalog):
    lang = t('pt-BR','en')
    suggestions = {
        'pdfword': ('wordpdf','pdfjpg','ocr','converter'),
        'jpgpdf': ('comprimirimagem','pdfjpg','juntarpdf','converter'),
        'pdfjpg': ('jpgpdf','editor','ocr','converter'),
        'comprimirimagem': ('foto','editor','jpgpdf','converter'),
        'wordpdf': ('pdfword','juntarpdf','comprimirpdf','converter'),
        'juntarpdf': ('jpgpdf','organizar','comprimirpdf','converter'),
        'comprimirpdf': ('comprimirimagem','juntarpdf','organizar','converter')
    }
    choices = suggestions.get(k, (*TASKS,'organizar'))
    label = t('Outras ferramentas para PDF e imagens','More PDF and image tools')
    links = ''.join(f'<a href="{url(name)}">{esc(catalog[name][lang]["name"])}<span aria-hidden="true">↗</span></a>' for name in choices)
    return f'<nav class="pdf-related" aria-label="{label}"><h2>{label}</h2><div>{links}</div></nav>'
