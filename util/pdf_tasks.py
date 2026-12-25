"""Dedicated, bilingual entry points to the on-device PDF engine."""
from html import escape as esc

TASKS = ('wordpdf', 'juntarpdf', 'comprimirpdf')

HELP = {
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
    merge = k == 'juntarpdf'
    accept = '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document' if word else '.pdf,application/pdf'
    button, limit, note = {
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
    sample = f'<button type="button" id="sample">{t("Testar com exemplo","Try a sample")}</button>' if word else ''
    return f'''<div id="prompt"><p id="file-tip">{limit}</p></div>
    <div class="drop" id="drop">
      <label for="files" id="pick">
        <img src="/util/art/converter.svg" alt="" width="120" height="106">
        <strong>{icon("file")}<span>{button}</span></strong>
        <span>{t("ou arraste e solte aqui","or drag and drop here")}</span>
        <input id="files" type="file" accept="{accept}" {'multiple' if merge else ''} aria-describedby="file-tip pdf-note">
      </label>
    </div>
    <p id="pdf-note" class="hint">{note}</p>
    <div id="selection" aria-live="polite"></div>
    {options}<p id="failure" role="alert" tabindex="-1"></p>
    <p id="progress" role="status" hidden></p>
    <div class="under-drop"><p class="local">{icon("shield")}{t("Tudo é feito no seu aparelho","Processed on your device")}</p>{sample}</div>'''

def guide(k, t, option):
    title, steps, answers = {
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
    choices = [name for name in (*TASKS, 'converter', 'organizar') if name != k]
    label = t('Outras ferramentas para PDF','More PDF tools')
    links = ''.join(f'<a href="{url(name)}">{esc(catalog[name][lang]["name"])}<span aria-hidden="true">↗</span></a>' for name in choices)
    return f'<nav class="pdf-related" aria-label="{label}"><h2>{label}</h2><div>{links}</div></nav>'
