"""Static interfaces for the tools with custom controls. Copy pinned codecs at build time only."""
import shutil
from pathlib import Path
from html import escape

new_keys = {'relogio','midia','foto','calculadora','unidades','sorteio'}

def copy_media(root, out):
    libs=out/'lib'
    core=root/'node_modules/mediabunny'
    extension=root/'node_modules/@mediabunny/mp3-encoder'
    shutil.copyfile(core/'dist/bundles/mediabunny.min.mjs',libs/'mediabunny.mjs')
    codec=(extension/'dist/bundles/mediabunny-mp3-encoder.min.mjs').read_text()
    # Use the same module instance as the converter, with a relative URL and no CDN.
    assert 'from"mediabunny"' in codec
    (libs/'mp3.mjs').write_text(codec.replace('from"mediabunny"','from"./mediabunny.mjs"'))
    notices=['Mediabunny and @mediabunny/mp3-encoder 1.66.8, Vanilagy and contributors.\nhttps://github.com/Vanilagy/mediabunny/tree/v1.66.8\nThe MP3 module has been adapted to import its dependency by relative URL.\n',
             (core/'LICENSE').read_text(), 'LAME MP3 encoder 3.100, https://lame.sourceforge.io/',
             (extension/'licenses/lame/LICENSE').read_text(),(extension/'licenses/lame/COPYING').read_text(),
             (extension/'README.md').read_text()]
    (libs/'media-licenses.txt').write_text('\n\n'.join(notices))

def tabs(items,label,name):
    return f'<div role="group" class="switcher" id="{name}" aria-label="{label}">'+''.join(
        f'<button type="button" data-choice="{k}" aria-pressed="{str(i==0).lower()}">{v}</button>' for i,(k,v) in enumerate(items))+'</div>'

def clock(t):
    sprite=(Path(__file__).parent/'assets/art/senhorita-minuto.svg').read_text().replace('<svg ', '<svg aria-hidden="true" focusable="false" ')
    tracks=[
      (t('Sons da Minuto','Minuto sounds'),[('bell','Sinos da Minuto','Minuto chimes'),('tide','Maré calma','Calm tide'),('pixel','Hora do jogo','Game time'),('pulse','Despertador','Wake-up call')]),
      (t('Fantasia e aventura','Fantasy and adventure'),[('crystal','Sinos de Cristal','Crystal bells'),('forest','Ocarina do bosque','Forest ocarina'),('moon','Valsa da Lua','Moon waltz'),('harbor','Farol de Recife','Recife lighthouse')]),
      (t('Para despertar devagar','Gentle mornings'),[('dew','Gotas de orvalho','Morning dew'),('sun','Primeiro sol','First sunlight'),('breeze','Brisa de verão','Summer breeze'),('garden','Jardim de papel','Paper garden')]),
      (t('Clássicos','Classics'),[('joy','Ode à Alegria · Beethoven','Ode to Joy · Beethoven'),('elise','Für Elise · Beethoven','Für Elise · Beethoven'),('star','Brilha, brilha, estrelinha','Twinkle, Twinkle, Little Star'),('brahms','Canção de ninar · Brahms','Lullaby · Brahms'),('autumn','Cânone em Ré · Pachelbel','Canon in D · Pachelbel'),('morning','Manhã · Grieg','Morning Mood · Grieg')])
    ]
    sounds=''.join(f'<optgroup label="{group}">'+''.join(f'<option value="{key}">{t(a,b)}</option>' for key,a,b in items)+'</optgroup>' for group,items in tracks)

    mode=tabs([('timer',t('Temporizador','Timer')),('stopwatch',t('Cronômetro','Stopwatch')),('alarm',t('Alarme','Alarm')),('focus','Pomodoro')],t('Modo do relógio','Clock mode'),'clock-mode')
    times='<b aria-hidden="true">:</b>'.join(f'<label><input id="time-{k}" value="{v}" inputmode="numeric" maxlength="2" autocomplete="off" aria-label="{l}"><span>{l}</span></label>' for k,v,l in [('h','00',t('Horas','Hours')),('m','05',t('Minutos','Minutes')),('s','00',t('Segundos','Seconds'))])
    presets=''.join(f'<button type="button" data-min="{n}">{n} min</button>' for n in [1,5,10,15,30])
    return f'''{mode}
      <div class="clock-friend">
        <button type="button" id="minuto" aria-label="{t('Conversar com a Senhorita Minuto','Talk to Senhorita Minuto')}"><span class="lookout"><span class="sky" aria-hidden="true"></span>{sprite}</span></button>
        <div class="aside-clock"><p id="speech" role="status">{t('Quanto tempo você quer marcar?','How long should I count down?')}</p>
          <button type="button" id="motion">{t('Pausar animação','Pause animation')}</button></div>
      </div>
      <div class="clock-stage">
        <div id="set-duration">{times}</div>
        <label hidden id="set-alarm">{t('Tocar às','Ring at')}<input type="time" id="ring-at" required></label>
        <div id="readout" role="timer" aria-live="off" hidden>00:00:00</div>
        <p id="time-note"></p>
        <progress id="clock-progress" max="1" value="0" hidden></progress>
        <div id="presets" class="chips">{presets}</div>
        <div id="focus-choices" hidden>
          <label>{t('Foco','Focus')}<select id="focus-length"><option>15</option><option selected>25</option><option>45</option><option>50</option></select>min</label>
          <label>{t('Pausa','Break')}<select id="break-length"><option>5</option><option>10</option><option>15</option></select>min</label>
        </div>
      </div>
      <p role="alert" id="clock-error"></p>
      <div class="clock-actions">
        <button type="button" id="start">{t('Iniciar','Start')}</button>
        <button type="button" id="lap" hidden>{t('Marcar volta','Lap')}</button>
        <button type="button" id="later" hidden>{t('Adiar 5 min','Snooze 5 min')}</button>
        <button type="button" id="reset">{t('Zerar','Reset')}</button>
      </div>
      <div id="sounds">
        <label for="tone">{t('Som','Sound')}</label>
        <select id="tone">{sounds}<option value="custom">{t('Meu áudio…','My audio…')}</option></select>
        <button type="button" id="hear" aria-pressed="false">▷ {t('Ouvir','Listen')}</button>
        <label hidden id="own">{t('Escolha um áudio que você pode usar. Tocam os primeiros 15 segundos. Até 10 MB.','Choose audio you can use. The first 15 seconds play. Up to 10 MB.')}<input type="file" id="my-tone" accept="audio/*"></label>
      </div>
      <div id="audio-level">
        <label for="volume">Volume</label><input type="range" id="volume" min="0" max="100" value="70"><output id="percent" for="volume">70%</output>
        <span id="muted" hidden>{t('Sem som. Aumente o volume para ouvir o alarme.','Muted. Turn up the volume to hear the alarm.')}</span>
      </div>
      <label id="awake" hidden><input type="checkbox" id="stay">{t('Manter a tela acesa durante a contagem','Keep screen awake while running')}</label>
      <p class="clock-foot">{t('Se o aparelho dormir ou o navegador suspender a página, o aviso pode atrasar ou não tocar. Para acordar, use também o alarme do celular.','If your device sleeps or the browser suspends this page, alerts may be late or silent. Use your phone alarm as a backup to wake up.')}</p>
      <ol id="laps" aria-live="polite" reversed></ol>'''

def media(t):
    options=tabs([('video',t('Vídeo','Video')),('mp3',t('Só áudio · MP3','Audio only · MP3'))],t('O que salvar','What to save'),'media-kind')
    return f'''{options}
    <label class="drop-zone" id="media-file">
      <span class="primary">{t('Escolher vídeo ou áudio','Choose video or audio')}</span>
      <span class="hint">{t('Do seu aparelho · MP4, MOV, WebM, MP3, WAV ou M4A','From this device · MP4, MOV, WebM, MP3, WAV or M4A')}</span>
      <input type="file" id="source-file" accept="video/*,audio/*,.mp4,.mov,.webm,.wav,.m4a,.mp3">
    </label>
    <details class="youtube"><summary>{t('O vídeo está no meu canal do YouTube','My video is on my YouTube channel')}<span aria-hidden="true">＋</span></summary>
      <ol><li>{t('Abra o','Open')} <a href="https://studio.youtube.com/" rel="noopener noreferrer" target="_blank">YouTube Studio ↗</a> {t('e entre em Conteúdo.','and select Content.')}</li>
      <li>{t('Ao lado do vídeo, abra o menu de três pontos e escolha Fazer download.','Next to the video, open the three-dot menu and choose Download.')}</li>
      <li>{t('Volte aqui, abra o arquivo e escolha a qualidade do vídeo ou do MP3.','Return here, choose the file and set the video or MP3 quality.')}</li></ol>
      <p>{t('Para exportar vários vídeos seus, use o','To export multiple uploads, use')} <a href="https://takeout.google.com/" target="_blank" rel="noopener noreferrer">Google Takeout ↗</a>.</p>
      <p>{t('Esta ferramenta trabalha com arquivos. Ela não baixa vídeos por link nem aumenta a resolução de origem.','This tool works with files. It does not download videos from links or upscale the original.')}</p>
    </details>
    <p id="media-info" role="status"></p>
    <div id="video-options" class="duo">
      <label>{t('Resolução','Resolution')}<select id="resolution">
        <option value="0">{t('Tamanho original','Original size')}</option>
        <option value="1080">1080p · Full HD</option><option value="720" selected>720p · HD</option>
        <option value="480">480p</option><option value="360">360p</option></select></label>
      <label>{t('Qualidade do vídeo','Video quality')}<select id="quality">
        <option value="light">{t('Arquivo menor','Smaller file')}</option><option value="medium" selected>{t('Equilibrada','Balanced')}</option>
        <option value="high">{t('Alta','High')}</option></select></label>
    </div>
    <label id="audio-options" hidden>{t('Qualidade do áudio','Audio quality')}<select id="audio-rate">
       <option value="96">96 kbps · {t('Voz','Speech')}</option><option value="128">128 kbps · {t('Leve','Small')}</option>
       <option value="192" selected>192 kbps · {t('Música','Music')}</option><option value="256">256 kbps</option><option value="320">320 kbps</option></select></label>
    <p class="hint" id="media-note"></p>
    <div class="run-row"><button class="primary" type="button" id="media-run" disabled>{t('Converter vídeo','Convert video')}</button>
    <button class="clear" type="button" id="media-clear" hidden>{t('Limpar','Clear')}</button></div>
    <progress max="1" id="media-progress" hidden></progress>
    <p role="status" id="media-status"></p>
    <p class="problem" role="alert" id="media-error"></p>
    <div id="media-result" class="result-box" hidden></div>
'''

def picture(t):
    return f'''<label class="drop-zone">
    <span class="primary">{t('Escolher foto','Choose photo')}</span>
    <span class="hint">JPG, PNG, WebP · {t('até 32 megapixels','up to 32 megapixels')}</span>
    <input id="picture" type="file" accept="image/jpeg,image/png,image/webp"></label>
    <p class="problem" id="photo-error" role="alert"></p>
    <div hidden id="photo-editor">
      <canvas id="image-preview" aria-label="{t('Prévia da cópia','Preview of resized image')}"></canvas>
      <p id="original" class="hint"></p>
      <div class="chips" id="photo-actions"><button type="button" data-scale=".5">50%</button><button type="button" data-scale=".75">75%</button><button type="button" data-scale="1">100%</button><button type="button" data-scale="2">2×</button><button type="button" data-scale="4">4×</button><button type="button" id="rotate">{t('Girar','Rotate')} 90°</button></div>
      <div class="duo"><label>{t('Largura','Width')} (px)<input type="number" id="width-px" min="1" max="16000" inputmode="numeric"></label>
        <label>{t('Altura','Height')} (px)<input type="number" id="height-px" min="1" max="16000" inputmode="numeric"></label></div>
      <label class="check"><input type="checkbox" checked id="ratio">{t('Manter proporção','Keep aspect ratio')}</label>
      <div class="duo"><label>{t('Salvar em','Save as')}<select id="photo-type"><option>JPG</option><option>WebP</option><option>PNG</option></select></label>
      <label id="quality-line">{t('Qualidade','Quality')} <output id="percent">85%</output><input id="photo-quality" type="range" min="10" max="100" value="85"></label></div>
      <p class="hint" id="photo-note"></p>
      <div class="run-row"><button type="button" id="make-photo" class="primary">{t('Preparar cópia','Prepare copy')}</button><button id="clear-photo" class="clear" type="button">{t('Limpar','Clear')}</button></div>
      <div id="photo-result" role="status" hidden class="result-box"></div>
    </div>'''

def calculator(t):
    def pad(labels):
        return ''.join(f'<button type="button" data-key="{escape(k)}">{escape(k)}</button>' for k in labels.split())
    return f'''<label for="expression">{t('Sua conta','Expression')}</label>
    <input type="text" inputmode="text" maxlength="160" autocomplete="off" spellcheck="false" id="expression" placeholder="{t('Ex. (35 + 15) × 2','Try (35 + 15) × 2')}">
    <output id="sum" for="expression" aria-live="polite">0</output>
    <div class="pad" id="basic">{pad('C ( ) ⌫ 7 8 9 ÷ 4 5 6 × 1 2 3 − 0 '+t(',','.')+' % +')}</div>
    <div class="run-row"><button id="math-copy" type="button" disabled>{t('Copiar','Copy')}</button><button type="button" id="equals" class="primary">= {t('Resultado','Calculate')}</button></div>
    <span id="math-notice" role="status"></span>
    <details id="science"><summary>{t('Funções científicas','Scientific functions')}<span>＋</span></summary>
      <label>{t('Ângulos','Angles')}<select id="angle"><option value="deg">{t('Graus','Degrees')}</option><option value="rad">{t('Radianos','Radians')}</option></select></label>
      <div class="pad">{pad('√ x² ^ π sin cos tan e ln log abs 1/x')}</div>
    </details>
    <section id="past" hidden><div class="run-row"><h2>{t('Últimas contas','History')}</h2><button type="button" id="erase">{t('Apagar','Clear')}</button></div><ol id="history"></ol></section>'''

def units(t):
    return f'''<label>{t('O que você quer converter?','What would you like to convert?')}<select id="category"></select></label>
     <label>{t('Valor','Value')}<input type="text" inputmode="decimal" autocomplete="off" maxlength="32" id="amount" value="1"></label>
     <div class="pair-units"><label>{t('De','From')}<select id="from-unit"></select></label>
       <button type="button" id="swap-units" aria-label="{t('Inverter unidades','Swap units')}">⇄</button>
       <label>{t('Para','To')}<select id="to-unit"></select></label></div>
     <section class="result-box"><p id="source-amount"></p><output id="converted" for="amount" aria-live="polite"></output>
       <div class="run-row"><button id="unit-copy" type="button">{t('Copiar resultado','Copy result')}</button><span role="status" id="unit-notice"></span></div></section>
     <div class="chips" id="common">{''.join(f'<button type="button" data-pair="{i}">{name}</button>' for i,name in enumerate(['lb → kg','in → cm','°F → °C','mi → km','L → mL']))}</div>'''

def random_draw(t):
    tabs_html=tabs([('numbers',t('Números','Numbers')),('names',t('Nomes','Names')),('die',t('Dado','Die')),('coin',t('Moeda','Coin'))],t('Tipo de sorteio','Draw type'),'draw-mode')
    return f'''{tabs_html}
      <div class="duo" id="number-range"><label>{t('De','From')}<input type="number" id="low" value="1"></label><label>{t('Até','To')}<input type="number" id="high" value="100"></label></div>
      <label id="list-label" hidden>{t('Um nome por linha','One name per line')}<textarea id="names" rows="5" maxlength="60000" autocomplete="off" placeholder="Ana&#10;Sam&#10;Lia"></textarea></label>
      <div id="how-many"><label>{t('Quantos resultados?','How many results?')}<input type="number" id="picks" min="1" max="100" value="1"></label>
        <label class="check"><input type="checkbox" id="unique" checked>{t('Sem repetir no mesmo sorteio','No repeats within a draw')}</label></div>
      <div class="run-row"><button type="button" id="draw" class="primary">{t('Sortear','Draw')}</button><button class="clear" id="draw-clear" type="button">{t('Limpar','Clear')}</button></div>
      <p class="problem" role="alert" id="draw-error"></p>
      <div class="result-box" id="picked" hidden><output id="draw-result" aria-live="polite"></output><div class="run-row"><button id="draw-copy" type="button">{t('Copiar resultado','Copy result')}</button><span id="draw-notice" role="status"></span></div></div>'''

def make_tools(t):
    yield 'relogio',clock(t),t(
     ['Qual relógio usar?', 'Escolha o temporizador para contar para trás, o cronômetro para medir uma atividade ou o alarme para tocar na próxima vez que o relógio marcar a hora escolhida. No cronômetro, cada volta mostra o tempo do trecho e o total.',
      'Para estudar com pausas, escolha Pomodoro. Comece com 25 minutos de foco e 5 de descanso. A cada toque, você decide quando iniciar a próxima etapa.',
      'Escolha um som e toque em Ouvir. Ajuste o volume aqui e confira o volume do aparelho. Em Meu áudio, o arquivo fica só na aba. Manter a tela acesa pode gastar mais bateria. Fechar ou recarregar a página encerra o relógio.'],
     ['Which mode should I use?', 'Use Timer to count down, Stopwatch to measure time or Alarm to ring at the next occurrence of a local time. Each stopwatch lap shows its own duration and the running total.',
      'For study breaks, try Pomodoro. Start with 25 minutes of focus and a 5-minute break. Choose when to start each next stage.',
      'Pick a sound and press Listen. Adjust the slider and check the device volume. My audio stays in this tab. Keeping the screen awake can use more battery. Closing or reloading this page stops the clock.'])
    credits='<a href="/util/lib/media-licenses.txt">Mediabunny</a> '+t('e','and')+' <a href="https://lame.sourceforge.io/" rel="noreferrer">LAME</a>.'
    yield 'midia',media(t),t(
     ['Como tirar o áudio de um vídeo?', 'Selecione Só áudio, abra o arquivo e escolha a qualidade. Para uma fala, 96 kbps ocupa pouco espaço. Para música, experimente 192 kbps. Um número maior não recupera detalhes perdidos na gravação.',
      'Para reduzir um vídeo, tente 720p e qualidade equilibrada. A saída será MP4 quando o navegador conseguir gravar nesse formato, ou WebM. A cópia usa a faixa de áudio principal. Confira som e imagem antes de apagar o original.',
      'O resultado pode ficar maior. Arquivos protegidos, alguns formatos e aparelhos mais antigos podem não funcionar. O limite é de 500 MB de entrada e 250 MB de saída. Mantenha esta página aberta. Conversão local com '+credits],
     ['How can I extract audio from a video?', 'Select Audio only, choose a file and pick the quality. For speech, 96 kbps saves space. For music, try 192 kbps. A higher bitrate cannot restore missing detail.',
      'To compress a video, try 720p at balanced quality. The output is MP4 where your browser supports recording it, or WebM. The copy uses the main audio track. Check picture and sound before deleting the original.',
      'Results may be larger. Protected files, certain formats and older devices may not work. Input is limited to 500 MB and output to 250 MB. Keep this page open. Local conversion with '+credits])
    yield 'calculadora',calculator(t),t(
     ['Como usar a calculadora', 'Use parênteses para mudar a ordem. Em 2 + 3 × 4, a multiplicação vem primeiro e o resultado é 14. Já (2 + 3) × 4 dá 20.',
      'A tecla % divide o número anterior por 100. Para descontar 15% de 200, digite 200 × (1 − 15%). Use log na base 10 e ln para o logaritmo natural. Os resultados são arredondados para exibição.'],
     ['Using the calculator', 'Use parentheses to change the order. In 2 + 3 × 4, multiplication comes first and the result is 14. In (2 + 3) × 4 the result is 20.',
      'The % key divides the previous number by 100. For 15% off 200, type 200 × (1 − 15%). Use log for base 10 and ln for the natural logarithm. Displayed values are rounded.'])
    yield 'foto',picture(t),t(
     ['Como diminuir uma imagem', 'Para deixar uma foto de 4.000 × 3.000 pixels com metade das medidas, toque em 50%. Ela ficará com 2.000 × 1.500 pixels. Alterar as dimensões muda o número de pixels. O tamanho em bytes depende também do formato e da qualidade.',
      'Escolha JPG para fotos e PNG para preservar transparência. WebP também permite transparência. A cópia é uma imagem estática e pode perder informações como o local da foto.'],
     ['How to make an image smaller', 'Choose 50% to resize a 4,000 × 3,000 pixel photo to 2,000 × 1,500 pixels. File size also depends on quality and format.',
      'Choose JPG for photos and PNG to preserve transparency. WebP also supports transparency. The copy is a still image and may lose metadata such as location.'])
    yield 'sorteio',random_draw(t),t(
     ['Como sortear sem repetir', 'Escreva um nome por linha, escolha quantos nomes tirar e mantenha a opção sem repetir. Nomes iguais, mesmo com outra combinação de maiúsculas e minúsculas, contam uma vez nesse modo. Diferencie os homônimos antes de sortear.',
      'Os dois extremos do intervalo podem sair. Uma nova rodada começa com a lista inteira. Use para brincadeiras e decisões informais. Não há registro auditável.'],
     ['How to pick without repeats', 'Enter one name per line, choose the count and leave No repeats selected. Identical names count once in this mode, ignoring case. Label people who share a name before drawing.',
      'Both ends of the range are included. A new round uses the full list again. Intended for games and informal choices. No audit record is stored.'])
    yield 'unidades',units(t),t(
     ['Como converter medidas', 'Escolha as duas unidades e digite o valor sem separador de milhar. Por exemplo, 1 milha equivale a 1,609344 quilômetro. As setas trocam as unidades e mantêm o número digitado.',
      'Um galão americano tem cerca de 3,785 litros. O imperial tem cerca de 4,546 litros. Para dados, MB e GB usam múltiplos de mil, enquanto MiB e GiB usam múltiplos de 1.024.'],
     ['How to convert measurements','Select both units and type your value without thousands separators. One mile is 1.609344 kilometers. The arrows switch the units while keeping your input number.',
      'A US gallon holds about 3.785 liters. An imperial gallon holds about 4.546 liters. For data, MB and GB use multiples of one thousand, while MiB and GiB use multiples of 1,024.'])
