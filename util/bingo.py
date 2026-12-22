"""Static party bingo controls, illustrations and instructions in both languages."""

def art(t):
    # The little folded-paper decorations are reused on the tickets and the table.
    figures = {
        'natal': (t('Natal','Christmas'), '''<path fill="#935442" d="M42 69h16v25H42z"/>
          <path fill="#19775f" d="M50 15 9 85h82z"/><path fill="#0c584b" d="M50 15v70h41z"/>
          <path fill="#4bad80" d="M50 13 16 66h68z"/><path fill="#268769" d="M50 13v53h34z"/>
          <path fill="#73cf98" d="M50 10 24 48h52z"/><path fill="#289371" d="M50 10v38h26z"/>
          <path fill="#ffcb4b" d="m50 0 4 9 10 1-8 7 3 10-9-5-9 5 3-10-8-7 10-1z"/>
          <circle fill="#ffe298" cx="39" cy="55" r="4"/><circle fill="#fb644f" cx="66" cy="72" r="5"/><circle fill="#ef4f3c" cx="54" cy="37" r="4"/>'''),
        'ano': (t('Ano Novo','New Year'), '''<path fill="#f6a024" d="m50 3 13 30 33 3-25 22 8 34-29-18-29 18 8-34L4 36l33-3z"/>
          <path fill="#ffda60" d="M50 3v48L37 33 4 36l46 15-29 41 8-34 21-7 29 41-8-34 25-22-46 15z"/>
          <path fill="#fff2aa" d="M50 3v48l13-18zM4 36l46 15-21 7z"/><path fill="#ee7a18" d="M50 51v23L21 92z"/>'''),
        'junina': (t('Festa Junina','June festival'), '''<path fill="#dd4d33" d="M50 2 92 34 57 76H43L8 34z"/>
          <path fill="#ffba35" d="m50 2-22 32 19 42h6l19-42z"/><path fill="#ffe386" d="M8 34h20L50 2zM50 2v32h22z"/>
          <path fill="#188f88" d="M50 34h22L53 76h-3zM8 34h20l19 42h-4z"/><path fill="#e55e35" d="m43 79-6 18 10-6 4 8 4-12 10 9-8-17z"/>'''),
        'festa': (t('Aniversário','Birthday'), '''<path fill="#e54a71" d="M12 38h76v52H12z"/><path fill="#b13964" d="M12 38h76v18zM50 90h38V48z"/>
          <path fill="#fb80a0" d="M6 29h88v17H6z"/><path fill="#ffd151" d="M40 29h20v61H40zM50 29 15 20 26 3l24 20L74 3l11 17z"/>
          <path fill="#ed902d" d="M50 29 26 3l24 20L74 3zM50 46h10v44H50z"/>'''),
        'pascoa': (t('Páscoa','Easter'), '''<path fill="#fff9ea" stroke="#8965ae" stroke-width="3" d="M30 46 11 6 31 9 50 43 69 9 89 6 70 46 92 72 63 94H37L8 72z"/>
          <path fill="#ec86a2" d="M32 44 19 14l23 27zM57 42l24-28-13 30z"/><path fill="#d3bce8" d="M50 43 70 46 92 72 63 94 50 86zM8 72l42 14-13 8z"/>
          <circle cx="34" cy="64" r="4" fill="#5f406d"/><circle cx="66" cy="64" r="4" fill="#5f406d"/><path fill="#c64275" d="M43 72h14l-7 7z"/>'''),
        'classico': (t('Clássico','Classic'), '''<path fill="#fd6753" d="M50 50 5 5h45zM50 50l45 45H50z"/><path fill="#ffb725" d="M50 50 5 95V50zM50 50 95 5v45z"/>
          <path fill="#148d8d" d="M5 5v45h45l45 45V50H50z"/><path fill="#3cbfb5" d="M5 95h45V50L95 5H50v45z"/><circle fill="#fff1c9" cx="50" cy="50" r="9"/>''')
    }
    symbols=''.join(f'<symbol id="fold-{key}" viewBox="0 0 100 100">{pic}</symbol>' for key,(_,pic) in figures.items())
    def folded(key):
        return f'<svg class="fold" aria-hidden="true" viewBox="0 0 100 100"><use href="#fold-{key}"/></svg>'
    choices=''.join(f'<button type="button" data-theme="{key}" aria-pressed="false">{folded(key)}<span>{name}</span></button>' for key,(name,_) in figures.items())
    return f'<svg class="fold-defs" aria-hidden="true" width="0" height="0">{symbols}</svg>',choices,folded('natal')


def icon(name):
    path={
        'settings':'M3 7h3m4 0h11M3 17h11m4 0h3M6 5h4v4H6zM14 15h4v4h-4z',
        'invite':'M3 3h6v6H3zM15 3h6v6h-6zM3 15h6v6H3zM15 15h2v3h4v3M21 15h.01M15 21h.01',
        'print':'M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6zM17 11h.5',
        'screen':'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
        'again':'M4 3v6h6M4 9a9 9 0 1 1 0 7',
        'sound':'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q7 7 0 14',
        'ball':'M6 4q6-4 12 0t2 13q-3 5-9 5T2 13Q1 7 6 4ZM7 10q1-3 4-3',
        'back':'m15 5-7 7 7 7','next':'m9 5 7 7-7 7','close':'M6 6l12 12M18 6 6 18',
    }[name]
    return f'<svg class="ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="{path}"/></svg>'


def game(t):
    symbols,choices,fold=art(t)
    def button(key,label,pic=''):
        return f'<button type="button" id="bg-{key}">{icon(pic or key)}<span>{label}</span></button>'
    def popup(key,label,content):
        return f'''<dialog id="bg-{key}" aria-labelledby="bg-title-{key}">
        <div class="bg-heading"><h2 id="bg-title-{key}">{label}</h2><button type="button" data-close aria-label="{t('Fechar','Close')}">{icon('close')}</button></div>
        {content}</dialog>'''

    settings=f'''
        <div class="bg-fields">
          <label>{t('Tamanho da cartela','Card size')}<select id="bg-rows"><option value="5">5 × 5 · A–E</option><option value="4">5 × 4 · A–D</option><option value="3">5 × 3 · A–C</option></select></label>
          <label>{t('Quantas cartelas?','How many cards?')}<input id="bg-count" min="1" max="100" step="1" type="number" inputmode="numeric" required></label>
          <label>{t('Números de 1 até','Numbers from 1 to')}<input id="bg-max" type="number" inputmode="numeric" min="15" max="200" step="1" required></label>
          <label>{t('Como ganhar','Win with')}<select id="bg-rule"><option value="line">{t('Uma linha','One line')}</option><option value="full">{t('Cartela cheia','Full card')}</option><option value="corners">{t('Quatro cantos','Four corners')}</option></select></label>
        </div>
        <div class="bg-presets">{''.join(f'<button type="button" data-max="{n}">1–{n}</button>' for n in (50,75,90,99))}</div>
        <label class="check"><input type="checkbox" id="bg-free">{t('Centro livre na cartela 5 × 5','Free center on 5 × 5 cards')}</label>
        <p id="bg-rule-note"></p>
        <div class="bg-math"><strong id="bg-possible" aria-live="polite"></strong>
          <details><summary>{t('Comparar faixas de números','Compare number ranges')}</summary><div id="bg-compare"></div>
          <p>{t('Contamos os conjuntos de números. Mudar só a posição dos mesmos números continua valendo como uma cartela.','We count sets of numbers. Rearranging the same numbers still counts as one card.')}</p></details>
        </div>
        <p id="bg-invalid" role="alert"></p>
        <p>{t('Gerar novas cartelas zera o sorteio e muda o convite. Para continuar com as mesmas, feche esta janela.','Making new cards clears the draw and changes the invitation. Close this window to keep your cards.')}</p>
        <button type="button" class="bg-primary" id="bg-create">{t('Gerar cartelas','Make cards')}</button>'''

    invitation=f'''
        <p>{t('Mostre o QR Code e dê um número de cartela diferente a cada pessoa. Você também pode enviar a cartela já escolhida.','Show the QR code and give each person a different card number. You can also send a specific card.')}</p>
        <label>{t('Quem vai receber?','Who is it for?')}<select id="bg-recipient"></select></label>
        <canvas id="bg-qr" role="img" aria-label="{t('QR Code para abrir a cartela','QR code to join the game')}"></canvas>
        <p id="bg-link"></p>
        <button id="bg-copy" class="bg-primary" type="button">{t('Copiar convite','Copy invitation')}</button>
        <div id="bg-copied" role="status"></div>
        <p>{t('Cante os números em voz alta. Cada pessoa marca no próprio celular. O convite não transmite o sorteio nem reserva cartelas.','Call numbers out loud. Each player marks their own phone. The invitation does not stream the draw or reserve cards.')}</p>'''
    confirm=f'<p id="bg-question"></p><button class="bg-primary" type="button" id="bg-yes"></button><button data-close type="button">{t("Cancelar","Cancel")}</button>'

    content=f'''{symbols}
      <div class="bg-decor" aria-hidden="true">{fold}{fold}</div>
      <div id="bg-themes" role="group" aria-label="{t('Tema da festa','Party theme')}">{choices}</div>
      <div id="bg-toolbar">
        {button('settings',t('Configurar','Settings'))}{button('invite',t('Convidar','Invite'))}
        {button('print',t('Imprimir / PDF','Print / PDF'))}{button('screen',t('Telão','Big screen'))}
      </div>
      <div id="bg-guest" hidden>
        <strong id="bg-welcome"></strong>
        <p>{t('Ouça quem está sorteando e toque nos números. O sorteio não chega pelo link.','Listen to the caller and tap each number. Calls are not streamed through this link.')}</p>
      </div>
      <div id="bg-board">
        <section id="bg-caller" aria-label="{t('Sorteio','Bingo caller')}">
          <div class="bg-top"><span id="bg-progress"></span>
            <button type="button" id="bg-sound" aria-pressed="false">{icon('sound')}<span>{t('Som','Sound')}</span></button>
            <button type="button" id="bg-exit" hidden>{icon('close')}{t('Sair','Exit')}</button>
          </div>
          <div class="bg-drum"><div id="bg-ball" role="status" aria-atomic="true"></div></div>
          <div class="bg-last"><span>{t('Anteriores','Previous')}</span><div id="bg-last"></div></div>
          <button type="button" id="bg-draw">{icon('ball')}<span>{t('Sortear número','Draw number')}</span></button>
          <div class="bg-tools"><button type="button" id="bg-panel">{t('Ver números','See numbers')}</button>{button('again',t('Reiniciar','Restart'))}</div>
        </section>
        <section id="bg-ticket" aria-label="{t('Cartela de bingo','Bingo card')}">
          <div class="bg-picker">
            <button type="button" id="bg-prev" aria-label="{t('Cartela anterior','Previous card')}">{icon('back')}</button>
            <select id="bg-card" aria-label="{t('Escolher cartela','Choose card')}"></select>
            <button type="button" id="bg-next" aria-label="{t('Próxima cartela','Next card')}">{icon('next')}</button>
          </div>
          <div id="bg-grid" class="bg-grid"></div>
          <div id="bg-stamp" role="status"></div>
        </section>
        <div id="bg-winners" role="status" hidden></div>
      </div>
      <div id="bg-notes"><div id="bg-summary"></div><button type="button" id="bg-clear" hidden>{t('Limpar marcações','Clear marks')}</button>
        <a id="bg-host" href="{t('/util/bingo/','/util/en/bingo/')}" hidden>{t('Organizar meu bingo','Host a bingo game')}</a>
      </div>
      <p id="bg-error" role="alert" hidden></p>
      {popup('setup',t('Configurar o bingo','Bingo settings'),settings)}
      {popup('sharing',t('Convidar para a sala presencial','Invite people to play in person'),invitation)}
      {popup('confirm',t('Nova rodada','New round'),confirm)}
      {popup('history',t('Painel do sorteio','Draw board'),'<p id="bg-total"></p><div id="bg-numbers"></div><p id="bg-order"></p>')}
      <div id="bg-pages" aria-hidden="true"></div>'''
    guide=t([
      'Como organizar um bingo em casa',
      'Escolha o tema e abra Configurar. Cada coluna leva uma letra de BINGO e cada linha vai de A até E na cartela de 5 × 5. Qualquer número da faixa pode sair em qualquer coluna. Basta cantar o número.',
      'Gere até 100 cartelas diferentes por rodada. Em Imprimir / PDF você pode imprimir o lote ou salvar em PDF. Para jogar no celular, abra Convidar, mostre o QR Code e combine quem fica com cada número de cartela.',
      'Para ganhar com uma linha, complete uma horizontal ou vertical. Na cartela quadrada também valem as duas diagonais principais. Você ainda pode escolher os quatro cantos ou a cartela cheia. A estrela no centro, quando ativada, já vale como marcada.',
      'O anfitrião confere todas as cartelas pelo sorteio, inclusive as que ficaram sem jogador. Para repetir com as mesmas cartelas, toque em Reiniciar e peça que cada pessoa limpe as marcações. Para trocar o lote, gere novas cartelas e distribua o novo convite.'
    ],[
      'How to host a bingo party',
      'Pick a theme and open Settings. The five columns spell BINGO and the rows on a 5 × 5 card run from A to E. Any number in the range can appear in any column. Just call the number.',
      'Make up to 100 different cards per round. Choose Print / PDF to print the set or save a PDF. For phones, select Invite, show the QR code and give each person their own card number.',
      'A line is a complete row or column. Both main diagonals count on square cards. You can also choose four corners or a full card. If enabled, the center star is already marked.',
      'The host checks all generated cards against the draw, including unassigned cards. To play another round with the same cards, use Restart and ask everyone to clear their marks. If you make a new set, send the new invitation.'
    ])
    return content,guide
