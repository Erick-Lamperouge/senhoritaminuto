"""Bilingual tuner controls and accessible labels for the local audio engine."""
from math import cos, sin, radians


def meter():
    def point(angle, radius):
        return f'{210 + radius*sin(radians(angle)):.2f} {255 - radius*cos(radians(angle)):.2f}'

    ticks = []
    for i in range(-10, 11):
        angle = i * 4.7
        color = '#8de8b7' if abs(i) <= 1 else '#d8ece2'
        ticks.append(f'<path d="M{point(angle,235)} L{point(angle,220 if i%5==0 else 227)}" stroke="{color}" stroke-width="{3 if i%5==0 else 1.5}"/>')
    for angle, label in ((-47,'−50'),(-23.5,'−25'),(0,'0'),(23.5,'+25'),(47,'+50')):
        x,y = point(angle,202).split()
        ticks.append(f'<text x="{x}" y="{y}" text-anchor="middle">{label}</text>')
    return f'''<svg class="tune-arc" viewBox="0 0 420 132" aria-hidden="true">
    <path d="M{point(-47,240)} A240 240 0 0 1 {point(47,240)}" stroke="#87a9a5" stroke-width="2" fill="none"/>
    <path d="M{point(-4.7,240)} A240 240 0 0 1 {point(4.7,240)}" stroke="#8af1b4" stroke-width="6" fill="none"/>
    {''.join(ticks)}
    <g id="tune-needle" opacity="0">
      <path fill="#ffd38a" d="M201 4h18l-9 36Z"/><path fill="#f99c60" d="M210 4h9l-9 36Z"/>
    </g></svg>'''


def panel(t):
    instruments = [
        ('violao','Violão','Acoustic guitar'), ('guitarra','Guitarra','Electric guitar'),
        ('baixo','Baixo','Bass guitar'), ('ukulele','Ukulele','Ukulele'),
        ('cavaquinho','Cavaquinho','Cavaquinho'), ('viola','Viola caipira','Brazilian viola'),
        ('bandolim','Bandolim','Mandolin'), ('violino','Violino','Violin'),
        ('arco','Viola de arco','Viola'), ('cello','Violoncelo','Cello'),
        ('acustico','Contrabaixo acústico','Double bass'), ('banjo','Banjo','Banjo'),
        ('livre','Outro · Cromático','Other · Chromatic')
    ]
    options = ''.join(f'<option value="{key}">{t(pt,en)}</option>' for key,pt,en in instruments)
    mic = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="8" y="2" width="8" height="13" rx="4"/><path d="M4.5 11a7.5 7.5 0 0 0 15 0M12 19v3M9 22h6"/></svg>'
    sound = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q7 7 0 14"/></svg>'
    body = f'''<div class="tune-pickers">
      <label>{t("Instrumento","Instrument")}<select id="instrument">{options}</select></label>
      <div class="tune-choice">
        <span id="tune-field">{t("Afinação","Tuning")}</span>
        <button type="button" id="tuning" aria-labelledby="tune-field tune-name" aria-haspopup="dialog" aria-controls="tune-list"><span id="tune-name"></span></button>
      </div>
    </div>
    <div class="tune-summary" id="tune-summary">
      <span id="tune-order"></span><strong id="tune-sequence"></strong>
      <button type="button" id="tune-reverse" aria-describedby="tune-order">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16l-4-4M20 17H4l4 4"/></svg>
        {t("Inverter","Reverse")}
      </button>
    </div>
    <dialog id="tune-list" aria-labelledby="tune-list-title" aria-describedby="tune-instrument">
      <div class="tune-list-head">
        <div><small id="tune-instrument"></small><h2 id="tune-list-title">{t("Escolha a afinação","Choose tuning")}</h2></div>
        <button type="button" id="tune-close" aria-label="{t('Fechar','Close')}">×</button>
      </div>
      <div id="tune-options"></div>
    </dialog>
    <div id="tune-screen" data-state="idle">
      <div class="tune-meter">
        {meter()}
        <div class="tune-note"><strong id="tune-note">—</strong><span id="tune-code"></span></div>
        <span class="tune-flat" aria-hidden="true">{t("Grave","Flat")}</span>
        <span class="tune-sharp" aria-hidden="true">{t("Agudo","Sharp")}</span>
      </div>
      <p id="tune-reading"></p>
      <div id="tune-advice" role="status" aria-live="polite" aria-atomic="true"></div>
    </div>
    <div class="tune-actions">
      <button type="button" class="primary" id="start" aria-pressed="false">{mic}<span>{t("Ativar microfone","Start microphone")}</span></button>
      <button type="button" class="outline" id="tune-play" data-key="reference" aria-pressed="false">{sound}<span>{t("Ouvir nota","Listen")}</span></button>
    </div>
    <p id="tune-error" role="alert" hidden></p>
    <div id="tune-manual">
      <div class="tune-caption">
        <span id="tune-title">{t("Escolha a corda","Choose a string")}</span>
        <button type="button" id="tune-auto" aria-pressed="true">{t("Automático","Auto")}</button>
      </div>
      <div id="tune-strings" role="group" aria-labelledby="tune-title"></div>
      <p id="tune-tip"></p>
    </div>
    <details class="tune-settings">
      <summary>{t("Ajustes de som","Sound settings")} <span id="tune-standard"></span></summary>
      <div class="tune-pickers">
        <label>{t("Lá de referência","Reference A4")}
          <select id="tune-a4">{''.join(f'<option value="{i}" {"selected" if i==440 else ""}>{i} Hz</option>' for i in range(415,467))}</select>
        </label>
        <label>{t("Volume da nota","Reference volume")} <output for="tune-volume" id="tune-percent">40%</output>
          <input id="tune-volume" type="range" min="0" max="100" value="40">
        </label>
      </div>
      <button type="button" id="tune-reset">{t("Voltar a 440 Hz e 40%","Reset to 440 Hz and 40%")}</button>
    </details>'''
    guide = (
        t('Como afinar o violão pelo celular','How to tune a guitar on your phone'),
        t('Escolha Violão e, em Afinação, toque em Padrão · 6 cordas. Da 1ª corda (a mais fina) à 6ª (a mais grossa), a sequência é Mi–Si–Sol–Ré–Lá–Mi. O primeiro Mi é agudo (E4) e o último é grave (E2).',
          'Choose Acoustic guitar, then Standard · 6 strings. From the 1st string (thinnest) to the 6th (thickest), the notes are E–B–G–D–A–E. The first E is high (E4) and the last E is low (E2).'),
        t('Prefere começar pela corda grossa? Toque em Inverter para ver Mi–Lá–Ré–Sol–Si–Mi. Só muda a ordem na tela. A afinação e os números das cordas continuam iguais.',
          'Prefer to start on the thickest string? Tap Reverse to see E–A–D–G–B–E. Only the display order changes. The tuning and string numbers stay the same.'),
        t('Toque em Ativar microfone e permita o acesso. Em um lugar silencioso, toque uma corda solta por vez e abafe as outras. Espere o som estabilizar. No modo automático o afinador sugere a corda mais próxima.',
          'Tap Start microphone and allow access. In a quiet place, play one open string at a time and mute the others. Let the sound settle. Auto mode suggests the nearest string.'),
        t('Se a corda estiver bem desafinada, toque no nome dela para fixar o alvo. Confira a corda e a oitava antes de mexer na tarraxa. Faça ajustes pequenos, sem forçar, até o ponteiro chegar ao centro. Se a corda já estiver muito esticada, pare e confira a afinação escolhida.',
          'If a string is far out of tune, tap its name to lock the target. Check the string and octave before turning the peg. Make small adjustments until the pointer reaches the center. If the string already feels too tight, stop and check your tuning.'),
        t('Sem microfone, escolha a corda e toque em Ouvir. Compare a nota com seu instrumento. Para afinar outro instrumento, use o modo cromático. Ele indica a nota mais próxima. Um semitom vale 100 cents e o centro da escala indica zero.',
          'Without a microphone, choose a string and tap Listen. Compare the pitch with your instrument. For other instruments, use chromatic mode to see the nearest note. One semitone equals 100 cents and the middle of the scale is zero.'),
        t('Se nada aparecer, confira a permissão do microfone no navegador. Em um baixo, aproxime o celular da caixa de som em volume baixo. O afinador foi feito para uma nota de cada vez. O áudio não é salvo nem enviado.',
          'If nothing appears, check your browser’s microphone permission. For bass, try bringing the phone closer to the amp at low volume. The tuner works with one note at a time. Audio is never saved or uploaded.')
    )
    return body,guide
