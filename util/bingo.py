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
        'carnaval': (t('Carnaval','Carnival'), """<path fill="#eb7426" d="M47 45 12 12l26 4 15 19L66 1l14 6-18 41z"/><path fill="#ee407e" d="m45 33 6-30 14 5-9 27z"/>
          <path fill="#7f469d" d="M5 34 49 46l46-12-4 32-16 18-25-6-25 6L9 66z"/><path fill="#b665bf" d="M5 34 25 84l25-6V46z"/><path fill="#ffd05b" d="m50 46 11 12-11 20-11-20z"/>
          <path fill="#fff6d8" d="m15 50 23 10-13 6zM85 50 62 60l13 6z"/>"""),
        'amor': (t('Casamento','Wedding'), """<path fill="#d44355" d="m50 92-45-45 4-24 21-14 20 16L70 9l21 14 4 24z"/><path fill="#f68b92" d="m50 92-45-45 45-22z"/><path fill="#f9b49c" d="M5 47 30 9l20 16-20 10z"/><path fill="#b32348" d="m50 92 45-45-45-22z"/><path fill="#ffbe66" d="M50 25 70 9l-7 23z"/>"""),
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
        'edit':'m4 16-1 5 5-1L21 7l-4-4zM14 6l4 4',
        'file':'M5 2h9l5 5v15H5zM14 2v6h5M9 12h6M9 16h5',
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


def game(t,room=None):
    symbols,choices,fold=art(t)
    def button(key,label,pic=''):
        return f'<button type="button" id="bg-{key}">{icon(pic or key)}<span>{label}</span></button>'
    def popup(key,label,content):
        return f'''<dialog id="bg-{key}" aria-labelledby="bg-title-{key}">
        <div class="bg-heading"><h2 id="bg-title-{key}">{label}</h2><button type="button" data-close aria-label="{t('Fechar','Close')}">{icon('close')}</button></div>
        {content}</dialog>'''

    print_options=f'''
      <div class="bg-editor">
        <div id="bg-fields-print">
          <div class="bg-fields bg-main-inputs">
            <div>
              <label for="bg-quantity">{t('Quantas imprimir?','Cards to print')}</label>
              <div class="bg-stepper">
                <button id="bg-minus" type="button" aria-label="{t('Uma cartela a menos','One fewer card')}">−</button>
                <input id="bg-quantity" type="number" min="1" step="1" value="30" inputmode="numeric" aria-describedby="bg-print-limit bg-print-error">
                <button id="bg-plus" type="button" aria-label="{t('Mais uma cartela','One more card')}">+</button>
              </div>
            </div>
            <label>{t('Cartelas por folha','Cards per sheet')}<select id="bg-layout">
              <option value="1">{t('1 · gigante','1 · extra large')}</option><option value="2">{t('2 · grandes','2 · large')}</option>
              <option value="4" selected>{t('4 · médias','4 · medium')}</option><option value="6">{t('6 · compactas','6 · compact')}</option>
              <option value="8">{t('8 · pequenas','8 · small')}</option><option value="9">{t('9 · mini','9 · mini')}</option>
              <option value="size">{t('Definir tamanho em cm','Set size in cm')}</option>
            </select></label>
          </div>
          <small id="bg-print-limit"></small>
          <div class="bg-presets" id="bg-amounts" role="group" aria-label="{t('Quantidades rápidas','Quick quantities')}">
            {''.join(f'<button type="button" data-quantity="{n}">{n}</button>' for n in [10,20,30,50])}
            <button type="button" data-quantity="all">{t('Todas','All')}</button>
          </div>
          <div class="bg-fields" id="bg-dimensions" hidden>
            <label>{t('Largura (cm)','Width (cm)')}<input id="bg-width" type="number" step="0.1" min="5" max="42" inputmode="decimal" value="8"></label>
            <label>{t('Altura (cm)','Height (cm)')}<input id="bg-height" type="number" step="0.1" min="6" max="42" inputmode="decimal" value="10"></label>
          </div>
          <div class="bg-from">
            <label>{t('Começar na nº','Start at card')}<input id="bg-first" type="number" min="1" step="1" value="1" inputmode="numeric" aria-describedby="bg-print-limit bg-print-error"></label>
            <button type="button" data-quantity="active"></button>
            <button type="button" data-quantity="extra"></button>
          </div>
          <div id="bg-stock" role="status"></div>
          <button type="button" id="bg-to-proof">{t('Ver prévia da folha','Preview the sheet')}{icon('next')}</button>
          <label>{t('Nome no topo (opcional)','Card heading (optional)')}<input id="bg-caption" type="text" autocomplete="off" placeholder="{t('Ex. Natal Santos','e.g. Family Christmas')}" maxlength="40" aria-describedby="bg-name-hint"></label>
          <small id="bg-name-hint">{t('Até duas palavras e 20 caracteres.','Up to two words and 20 characters.')}</small>
          <details id="bg-personal">
            <summary>{t('Um nome para cada cartela','A name for each card')}</summary>
            <p><strong id="bg-name-range"></strong> {t('Digite um nome por linha. Deixe a linha vazia para usar o nome geral. Os nomes ficam nesta aba.','Enter one name per line. Leave a blank line to use the common heading. Names stay in this tab.')}</p>
            <label>{t('Lista de nomes','Names')}<textarea id="bg-names" autocomplete="off" rows="4" maxlength="4000" spellcheck="false" aria-describedby="bg-name-range"></textarea></label>
          </details>
          <div class="bg-fields bg-finish">
            <label>{t('Estilo da cartela','Card style')}<select id="bg-style">
              <option value="party">{t('Festa de papel','Paper party')}</option><option value="retro">{t('Bilhete retrô','Vintage ticket')}</option>
              <option value="garden">{t('Jardim de estrelas','Star garden')}</option><option value="simple">{t('Minimalista','Minimal')}</option>
            </select></label>
            <label class="check"><input id="bg-mono" type="checkbox">{t('Preto e branco','Black and white')}</label>
          </div>
          <details id="bg-paper-options">
            <summary>{t('Papel, margens e recorte','Paper, margins and cutting')}</summary>
            <div class="bg-fields">
              <label>{t('Papel','Paper')}<select id="bg-paper"><option>A4</option><option value="letter">{t('Carta','Letter')}</option><option>A3</option><option>A5</option></select></label>
              <label>{t('Orientação','Orientation')}<select id="bg-orient"><option value="portrait">{t('Retrato','Portrait')}</option><option value="landscape">{t('Paisagem','Landscape')}</option></select></label>
            </div>
            <div class="bg-fields">
              <label>{t('Margem (mm)','Margin (mm)')}<input id="bg-margin" type="number" min="0" max="30" step="1" inputmode="numeric" value="10"></label>
              <label>{t('Espaço (mm)','Gap (mm)')}<input id="bg-gap" type="number" min="0" max="15" step="1" inputmode="numeric" value="4"></label>
            </div>
            <label class="check"><input id="bg-trim" type="checkbox" checked>{t('Guias de corte','Cut guides')}</label>
            <label class="check"><input id="bg-credit" type="checkbox" checked>{t('Mostrar o link da Senhorita Minuto','Include the Senhorita Minuto link')}</label>
            <small>{t('O link ajuda a divulgar o Bingo. Você decide se ele aparece.','The link helps people find Bingo. You decide whether to include it.')}</small>
          </details>
        </div>
        <section class="bg-paper-view" tabindex="-1" aria-label="{t('Prévia da impressão','Print preview')}">
          <div class="bg-pagination">
            <button type="button" id="bg-prev-sheet" aria-label="{t('Folha anterior','Previous sheet')}">{icon('back')}</button>
            <strong id="bg-index"></strong>
            <button type="button" id="bg-next-sheet" aria-label="{t('Próxima folha','Next sheet')}">{icon('next')}</button>
          </div>
          <div id="bg-proof"></div>
          <button id="bg-to-inputs" type="button">{icon('back')}{t('Voltar aos ajustes','Back to options')}</button>
          <div id="bg-measure" role="status"></div>
          <p>{t('Ao imprimir, use o papel escolhido, escala 100% e desative os cabeçalhos e rodapés do navegador.','Use the selected paper at 100% scale. Turn off browser headers and footers.')}</p>
        </section>
      </div>
      <div class="bg-print-buttons">
        <button type="button" id="bg-finish" data-close>{t('Ir ao jogo','Go to game')}</button>
        <div class="bg-tally">
          <strong id="bg-print-total" role="status"></strong>
          <div role="alert" id="bg-print-error"></div>
          <button type="button" id="bg-print-fix" hidden></button>
        </div>
        {button('print-now',t('Imprimir','Print'),'print')}
        {button('download',t('Baixar PDF','Save PDF'),'file')}
      </div>'''

    settings=f'''
      <div id="bg-game-fields">
        <div class="bg-setting-body">
          <div class="bg-fields bg-counts">
            <div>
              <label for="bg-max">{t('Bolas no sorteio','Bingo balls')}</label>
              <input id="bg-max" type="number" inputmode="numeric" min="15" max="200" step="1" required aria-describedby="bg-pool-hint bg-invalid">
              <small id="bg-pool-hint"></small>
            </div>
            <div>
              <label for="bg-count">{t('Cartelas no jogo','Cards in play')}</label>
              <input id="bg-count" min="1" max="100" step="1" type="number" inputmode="numeric" required aria-describedby="bg-capacity bg-invalid">
              <small id="bg-capacity"></small>
            </div>
          </div>
          <div class="bg-presets" role="group" aria-label="{t('Faixas de números','Number ranges')}">
            {''.join(f'<button type="button" data-max="{n}">1–{n}</button>' for n in (50,75,90,99,100))}
          </div>
          <div id="bg-pool" role="status"></div>
          <div class="bg-fields bg-formats">
            <label>{t('Tamanho','Card grid')}<select id="bg-rows"><option value="5">5 × 5</option><option value="4">5 × 4</option><option value="3">5 × 3</option></select></label>
            <label>{t('Como ganhar','Win with')}<select id="bg-rule"><option value="line">{t('Uma linha','One line')}</option><option value="full">{t('Cartela cheia','Full card')}</option><option value="corners">{t('Quatro cantos','Four corners')}</option></select></label>
          </div>
          <p id="bg-rule-note"></p>
          <div class="bg-checks">
            <label class="check"><input type="checkbox" id="bg-organize" aria-controls="bg-order-options">{t('Organizar por coluna','Sort by column')}</label>
            <label class="check" id="bg-free-field"><input type="checkbox" id="bg-free">{t('Centro livre','Free center')}</label>
          </div>
          <div id="bg-order-options" hidden>
            <div id="bg-ranges" aria-live="polite"></div>
            <label>{t('Numeração','Number range')}<select id="bg-start"><option value="1" selected>1</option><option value="0">0</option></select></label>
          </div>
          <details id="bg-appearance" class="bg-option">
            <summary>{t('Tema','Theme')} <strong id="bg-current-theme"></strong></summary>
            <div id="bg-themes" role="group" aria-label="{t('Tema da festa','Party theme')}">{choices}</div>
          </details>
          <div class="bg-math">
            <details class="bg-option"><summary>{t('Quantas cartelas diferentes posso criar?','How many different cards can I make?')}</summary>
            <strong id="bg-possible"></strong><div id="bg-compare"></div>
            <p>{t('Cada cartela precisa ter um conjunto diferente de números. Aumente o número de bolas para ter mais combinações. O jogo aceita até 100 cartelas por vez.','Each card needs a different set of numbers. Add more balls for more combinations. You can play with up to 100 cards at once.')}</p></details>
          </div>
          <button id="bg-new-cards" type="button">{t('Gerar outras cartelas','Make a fresh set')}</button>
        </div>
        <div class="bg-setup-actions">
          <div id="bg-correction" hidden>
            <div id="bg-invalid" role="alert"></div>
            <button id="bg-fit-count" type="button" hidden></button>
            <button id="bg-fit-max" type="button" hidden></button>
          </div>
          <div id="bg-change-note"></div>
          <div class="bg-choices">
            <button type="button" class="bg-primary" id="bg-create"></button>
            {button('setup-print',t('Imprimir ou PDF','Print or PDF'),'print')}
          </div>
        </div>
      </div>
      <div id="bg-printing" hidden>
        <div class="bg-print-bar">
          <button type="button" id="bg-back">{icon('back')}{t('Editar jogo','Edit game')}</button>
          <span id="bg-print-game"></span>
        </div>
        {print_options}
      </div>'''

    invitation=f'''
        <div id="bg-online" data-service="{room or ''}" hidden>
          <button id="bg-live-start" type="button" class="bg-primary">{t('Criar sala ao vivo','Start a live room')}</button>
          <button id="bg-live-stop" type="button" class="bg-primary" hidden>{t('Encerrar a transmissão','Stop broadcast')}</button>
          <p id="bg-live-note" role="status"></p>
          <small>{t('Ao vivo, a Vercel guarda temporariamente o código da sala e os números sorteados. A transmissão pode parar se a cota gratuita acabar. Nomes e marcações ficam nesta aba.','In live mode, Vercel temporarily stores a room code and called numbers. Streaming may stop at the free quota. Names and marks stay in this tab.')}</small>
        </div>
        <p>{t('Mostre o QR Code e dê um número de cartela diferente a cada pessoa. Você também pode enviar a cartela já escolhida.','Show the QR code and give each person a different card number. You can also send a specific card.')}</p>
        <label>{t('Quem vai receber?','Who is it for?')}<select id="bg-recipient"></select></label>
        <canvas id="bg-qr" role="img" aria-label="{t('QR Code para abrir a cartela','QR code to join the game')}"></canvas>
        <p id="bg-link"></p>
        <button id="bg-copy" class="bg-primary" type="button">{t('Copiar convite','Copy invitation')}</button>
        <div id="bg-copied" role="status"></div>
        <p id="bg-tip-live" hidden>{t('Este convite atualiza os números ao vivo. Distribua uma cartela por pessoa. Não há reserva automática.','This invitation shows calls live. Assign a different card to each person. There are no automatic reservations.')}</p>
        <p id="bg-tip-local">{t('Cante os números em voz alta. Cada pessoa marca no próprio celular. O convite não transmite o sorteio nem reserva cartelas.','Call numbers out loud. Each player marks their own phone. The invitation does not stream the draw or reserve cards.')}</p>'''
    confirm=f'<p id="bg-question"></p><button class="bg-primary" type="button" id="bg-yes"></button><button data-close type="button">{t("Cancelar","Cancel")}</button>'

    naming=f'''<label id="bg-name-label">{t('Nome na cartela','Name on the card')}<input type="text" id="bg-alias" maxlength="40" autocomplete="off" aria-describedby="bg-alias-tip bg-name-error"></label>
      <p id="bg-alias-tip">{t('Até 2 palavras e 20 caracteres. Deixe em branco para remover. O nome fica nesta aba e não entra no convite.','Up to 2 words and 20 characters. Leave blank to remove. This name stays in your tab and is not in the invitation.')}</p>
      <p role="alert" id="bg-name-error"></p>
      <button type="button" class="bg-primary" id="bg-name-ok">{t('Salvar nome','Save name')}</button>'''
    content=f'''{symbols}
      <div class="bg-decor" aria-hidden="true">{fold}{fold}</div>
      <div id="bg-toolbar">
        <button type="button" id="bg-settings" aria-haspopup="dialog">{icon('settings')}<span>{t('Configurar bingo','Bingo settings')}<small>{t('Cartelas e impressão','Cards and printing')}</small></span></button>
        <button type="button" id="bg-invite">{icon('invite')}<span>{t('Convidar','Invite')}<small>{t('Sala ao vivo e QR Code','Live room and QR code') if room else t('Link e QR Code','Link and QR code')}</small></span></button>
      </div>
      <div id="bg-overview"></div>
      <div id="bg-signal" hidden><span id="bg-status" role="status"></span> <button id="bg-retry" type="button" hidden>{t('Reconectar','Reconnect')}</button></div>
      <div id="bg-guest" hidden>
        <strong id="bg-welcome"></strong>
        <div id="bg-feed" hidden><strong id="bg-current" role="status">—</strong><span id="bg-recent"></span><button type="button" id="bg-all-calls">{t('Histórico','History')}</button></div>
        <p id="bg-guest-tip">{t('Ouça quem está sorteando e toque nos números. O sorteio não chega pelo link.','Listen to the caller and tap each number. Calls are not streamed through this link.')}</p>
      </div>
      <div id="bg-board">
        <section id="bg-caller" aria-label="{t('Sorteio','Bingo caller')}">
          <div class="bg-top"><span id="bg-progress"></span><span id="bg-draw-range"></span>
            <button type="button" id="bg-sound" aria-pressed="false">{icon('sound')}<span>{t('Som','Sound')}</span></button>
            <button type="button" id="bg-exit" hidden>{icon('close')}{t('Sair','Exit')}</button>
          </div>
          <div class="bg-drum"><div id="bg-ball" role="status" aria-atomic="true"></div></div>
          <div class="bg-last"><span>{t('Anteriores','Previous')}</span><div id="bg-last"></div></div>
          <button type="button" id="bg-draw">{icon('ball')}<span>{t('Sortear número','Draw number')}</span></button>
          <div class="bg-tools">{button('screen',t('Telão','Big screen'))}<button type="button" id="bg-panel">{t('Ver números','See numbers')}</button>{button('again',t('Reiniciar','Restart'))}</div>
        </section>
        <section id="bg-ticket" aria-label="{t('Cartela de bingo','Bingo card')}">
          <div id="bg-preview">{fold}<span>{t('Prévia da cartela','Card preview')}</span>{fold}</div>
          <div class="bg-picker">
            <button type="button" id="bg-prev" aria-label="{t('Cartela anterior','Previous card')}">{icon('back')}</button>
            <select id="bg-card" aria-label="{t('Escolher cartela','Choose card')}"></select>
            <button type="button" id="bg-next" aria-label="{t('Próxima cartela','Next card')}">{icon('next')}</button>
          </div>
          <button type="button" id="bg-name">{icon('edit')}<span id="bg-custom-name"></span></button>
          <div id="bg-grid" class="bg-grid"></div>
          <div id="bg-stamp" role="status"></div>
        </section>
        <div id="bg-winners" role="status" hidden></div>
      </div>
      <div id="bg-notes"><div id="bg-summary"></div><button type="button" id="bg-clear" hidden>{t('Limpar marcações','Clear marks')}</button>
        <a id="bg-host" href="{t('/util/bingo/','/util/en/bingo/')}" hidden>{t('Organizar meu bingo','Host a bingo game')}</a>
      </div>
      <p id="bg-error" role="alert" hidden></p>
      {popup('naming',t('Personalizar cartela','Personalize card'),naming)}
      {popup('setup',t('Configurar o bingo','Bingo settings'),settings)}
      {popup('sharing',t('Cartelas no celular','Play on a phone'),invitation)}
      {popup('confirm',t('Nova rodada','New round'),confirm)}
      {popup('history',t('Painel do sorteio','Draw board'),'<p id="bg-total"></p><div id="bg-numbers"></div><p id="bg-order"></p>')}
      <div id="bg-pages" aria-hidden="true"></div>'''
    guide=t([
      'Como organizar um bingo em casa',
      'Em Configurar bingo, escolha quantas bolas e cartelas vai usar. Com 50 bolas, as cartelas e o sorteio vão de 1 a 50. Marque Organizar por coluna para separar as letras por faixa. O B vai de 1 a 10 e o O, de 41 a 50. Só inclua o zero se quiser jogar de 0 a 49.',
      'Para começar agora, toque em Jogar sem imprimir. Se quiser as cartelas em papel, escolha Imprimir ou PDF. Antes do sorteio, confira se a faixa de números e o código do lote no rodapé das cartelas são os mesmos do painel. Se já imprimiu 10 e precisa de mais, escolha só as novas a partir da nº 11. As 10 primeiras continuam iguais. Para jogar no celular, abra Convidar e combine quem fica com cada cartela.',
      'Para ganhar com uma linha, complete uma horizontal ou vertical. Na cartela quadrada também valem as duas diagonais principais. Você ainda pode escolher os quatro cantos ou a cartela cheia. A estrela no centro, quando ativada, já vale como marcada.',
      'O anfitrião confere todas as cartelas pelo sorteio, inclusive as que ficaram sem jogador. Para repetir com as mesmas cartelas, toque em Reiniciar e peça que cada pessoa limpe as marcações. Para trocar o lote, gere novas cartelas e distribua o novo convite.'
    ],[
      'How to host a bingo party',
      'Open Bingo settings to choose the number of balls and cards. With 50 balls, both the draw and the cards use 1 to 50. Select Sort by column for a separate range per letter. B runs from 1 to 10 and O from 41 to 50. Include zero only to play from 0 to 49.',
      'Play without printing or choose Print or PDF. Check the number range and set code on your printed cards against the game before drawing. Already printed 10? Choose new cards only to start at #11. The first 10 stay the same. To play on phones, choose Invite and assign each player a card number.',
      'A line is a complete row or column. Both main diagonals count on square cards. You can also choose four corners or a full card. If enabled, the center star is already marked.',
      'The host checks all generated cards against the draw, including unassigned cards. To play another round with the same cards, use Restart and ask everyone to clear their marks. If you make a new set, send the new invitation.'
    ])
    if room:
        guide.insert(2,t('Para transmitir, abra Convidar, toque em Criar sala ao vivo e distribua o novo QR Code. Mantenha a tela do moderador aberta. A transmissão depende da internet e pode expirar após duas horas sem sorteio. Sem transmissão, cante os números em voz alta.','To broadcast, choose Invite, start a live room and share the new QR code. Keep the host tab open. Live updates need internet and may expire after two hours without a draw. You can always call the numbers aloud.'))
    return content,guide
