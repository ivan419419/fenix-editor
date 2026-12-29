# Tutorial — Show com transições (o vídeo “simplesmente perfeito”)

Receita do vídeo aprovado em 29/12/2026: cerca de **1 minuto de show**,
com um **clipe de paisagens** entrando nas transições para não ficar só
imagem do palco. Resultado: **62,8 segundos, vertical 720×1280**.

Você pode fazer de três jeitos:

1. **No celular, no Fênix Editor** — o caminho mais simples, botão por botão.
2. **No Linux Mint, no Fênix Editor pelo navegador** — os mesmos botões,
   com tela grande e mouse.
3. **No Linux Mint, no Kdenlive ou FFmpeg** — o caminho que reproduz
   exatamente o efeito do vídeo aprovado (fundo desfocado + crossfade
   de 0,8s). É o caminho “profissional”, um pouco mais trabalhoso.

> **Diferença honesta:** o vídeo aprovado foi montado com FFmpeg.
> Nele, o show (quase quadrado) entra com **fundo desfocado** preenchendo
> a tela vertical sem cortar rostos, e as paisagens entram com
> **crossfade de 0,8 segundo** (uma imagem dissolve na outra) com zoom
> suave. No Fênix Editor de hoje, a transição **Fade** dissolve a partir
> do preto em 0,45s e o vídeo preenche a tela cortando as laterais
> (dá para ajustar com zoom/enquadramento). O resultado fica muito
> parecido e bonito, mas não é idêntico. Para o idêntico, use o
> caminho 3.

---

## A receita (vale para os três caminhos)

### Material

- **Vídeo do show** (o principal, com o áudio que vai tocar o tempo todo).
- **Vídeo de paisagens** (sem áudio, só para as inserções).

### Estrutura que funcionou

| Parte | O que entra | Tempo aproximado |
|---|---|---|
| Abertura | Paisagem (estrada/montanha) dissolvendo para o show | 3–4s |
| Show 1 | Primeiro trecho bom do show | ~13s |
| Inserção | Paisagem (cachoeira) | 3–4s |
| Show 2 | Segundo trecho, câmera diferente | ~15s |
| Inserção | Paisagem (estrada) | 3–4s |
| Show 3 | Terceiro trecho, refrão/clímax | ~15s |
| Inserção | Paisagem (pássaro ao pôr do sol / praia) | 3–4s |
| Show 4 (final) | Último trecho do show, com a chamada no fim | ~10s |

- Show somado: **cerca de 53s brutos** (com as dissolvências, o vídeo
  final fecha em ~63s).
- **Áudio do show contínuo** por baixo de tudo, inclusive durante as
  paisagens — é isso que dá a sensação de “um vídeo só”.
- **Texto no topo o tempo todo:** `Ali que está o ouro`
- **Chamada no final (últimos ~4s):** `Segue para mais nostalgia`
- **Formato final:** vertical **9:16, 720×1280**.

### Regras de ouro da montagem

1. **Troque de imagem a cada 10–15 segundos.** É isso que segura a atenção.
2. **Paisagem nunca passa de 4s.** Ela é respiro, não é o assunto.
3. **O áudio nunca para.** Mesmo com paisagem na tela, a música continua.
4. **Escolha trechos do show com câmera diferente** (perto, longe, plateia).
5. **Texto curto e grande.** Uma frase só, legível de longe.

---

## Caminho 1 — Celular, no Fênix Editor

Abra o editor: **https://fenix-editor-sable.vercel.app**
(Se ele abrir uma versão antiga, feche e reabra uma vez.)

### Passo 1 — Criar o projeto no preset certo

1. Na tela inicial, toque em **⭐ Meus presets (Ivan)**.
2. Toque em **Achados Anos Dourados**.
   - Isso já deixa: vertical 9:16, texto “Ali que está o ouro”,
     transição Fade nos clipes novos e chamada sugerida.

### Passo 2 — Importar os dois vídeos

1. Toque no botão laranja **＋ Importar vídeos e fotos**
   (ou no botão **＋ Importar vídeo da galeria** dentro da prévia).
2. Escolha **Fotos e vídeos**, selecione o **vídeo do show** e toque
   **Concluir**. Espere o aviso de sucesso com nome e tamanho.
3. Repita e importe também o **vídeo de paisagens**.
   - Se escolher e não puxar, use o botão dourado
     **🖼 Escolher da galeria (todos os arquivos)**.

Agora os dois vídeos estão na linha do tempo, um atrás do outro.
Vamos cortar e intercalar.

### Passo 3 — Cortar o show em 4 trechos

Trabalhe **só no clipe do show** primeiro:

1. Toque no clipe do show para selecionar.
2. Arraste as **alças das pontas** para deixar só o primeiro trecho bom
   (uns 13s). Use a régua de tempo e o botão **＋ Zoom** da linha do
   tempo para enxergar melhor.
3. Para os outros trechos: importe o show de novo (Passo 2) e corte
   outro pedaço. Repita até ter **4 clipes de show**, cada um com
   câmera/momento diferente.
   - Atalho: selecione o clipe, posicione o cursor dourado e toque
     **✂ Dividir no cursor** para partir um clipe em dois.

### Passo 4 — Cortar as paisagens em inserções

1. Faça o mesmo com o vídeo de paisagens: **4 clipes curtinhos**,
   de **3 a 4 segundos** cada (estrada, cachoeira, pôr do sol, praia).

### Passo 5 — Intercalar na linha do tempo

Arraste os blocos (segure e arraste) para ficar nesta ordem:

```
paisagem → show 1 → paisagem → show 2 → paisagem → show 3 → paisagem → show 4
```

Confira a **Duração final** mostrada no editor: mire **60–65 segundos**.
Passou muito? Encurte os trechos de show pelas alças.

### Passo 6 — Transições

1. Toque em cada clipe e, em **Transição de entrada**, escolha
   **Fade (dissolver)**.
   - Com o preset Achados, os clipes novos já nascem com Fade;
     confira mesmo assim.
2. **Flash 🔥** só se quiser um clarão de palco em um momento forte.
   Não use em tudo, cansa a vista.

### Passo 7 — Áudio contínuo (o truque principal)

O áudio de cada clipe toca só no seu pedaço. Para a música não parar
nas paisagens:

1. Toque em cada **clipe de paisagem** e baixe o **volume dele para 0**
   (ele não tem áudio mesmo, mas garante silêncio limpo).
2. Nos clipes de show, deixe o volume em **100%**.
3. Se quiser a música por baixo de tudo sem corte nenhum, o caminho
   exato é o do Mint (Caminho 3). No celular, como os trechos são do
   mesmo show, os cortes de áudio ficam quase imperceptíveis se você
   cortar em cima da batida.

### Passo 8 — Texto e chamada

1. Barra inferior → **Texto**: confira `Ali que está o ouro`,
   posição **em cima**, tamanho grande, fundo ligado.
   Dá para **arrastar o texto com o dedo** na prévia.
2. Em **📣 Chamada para ação (CTA)**: ligue **Mostrar chamada no fim**,
   texto `Segue para mais nostalgia`, tempo **4s**.
   Toque **▶ Ver chamada** para conferir.

### Passo 9 — Conferir e exportar

1. Toque **▶ Tocar** e assista inteiro uma vez. Veja se nenhum rosto
   ficou cortado: se ficou, selecione o clipe e ajuste **zoom** e
   **enquadramento ↔/↕**.
2. Barra inferior → **Exportar**.
3. Confira o formato mostrado (MP4 H.264/AAC quando o aparelho
   confirma; senão WebM — os dois postam normal no TikTok/YouTube).
4. Toque **⬇ Exportar vídeo** e acompanhe a **porcentagem grande**.
   A exportação é em tempo real: ~63s de vídeo levam ~63s.
   **Não feche a aba** até chegar em 100%.
5. Toque **Baixar** (ou **Compartilhar**) e poste.

### Passo 10 — Guardar o projeto

Em **Exportar**, baixe também o **projeto.json**. Com ele você reabre
a mesma montagem no Mint e só reconecta os vídeos pelo nome.

---

## Caminho 2 — Linux Mint, Fênix Editor no navegador

É o mesmo editor, com tela grande:

1. Abra o atalho **Fênix Editor** na Área de Trabalho
   (ou https://fenix-editor-sable.vercel.app no Chrome).
2. Siga os **mesmos Passos 1 a 9** do celular, clicando com o mouse.
   Arrastar blocos e alças é bem mais fácil aqui.
3. Guarde os arquivos nas pastas que já existem:
   - vídeos originais em `~/Videos/FenixEditor/Importados`
   - exportado em `~/Videos/FenixEditor/Exportados`
   - projeto.json em `~/Videos/FenixEditor/Projetos`
4. Para levar o projeto do celular para o Mint (ou o contrário):
   baixe o **projeto.json** num aparelho, abra no outro com
   **⬆ Importar projeto.json** e toque **🔗 Reconectar arquivos do
   projeto**, escolhendo os mesmos vídeos. Os ajustes vêm todos;
   só os vídeos pesados ficam de fora do arquivo.

Vantagem do Mint: exportar não trava o celular e a prévia é grande.
Limite: a exportação continua em tempo real (~1 minuto para este vídeo).

---

## Caminho 3 — Linux Mint, efeito exato (Kdenlive ou FFmpeg)

Este reproduz o vídeo aprovado: **fundo desfocado + crossfade 0,8s +
zoom suave + áudio contínuo**.

### Opção 3A — Kdenlive (visual, com mouse)

O Kdenlive já está instalado no seu Mint.

1. Abra o **Kdenlive** → **Novo projeto**.
2. Em **Configurações do projeto**, escolha perfil **Vertical**
   (720×1280, 30 fps). Se não tiver, crie um personalizado 720×1280.
3. Arraste os dois vídeos para a **caixa de projeto** (canto esquerdo).
4. Na linha do tempo, monte na **faixa V1** a mesma ordem da receita:
   paisagem, show 1, paisagem, show 2… Cortando com a ferramenta
   **tesoura** (tecla **X**) e arrastando as pontas.
   - Para **sobrepor** as pontas e dissolver: arraste um clipe por
     cima do outro por **0,8s** — o Kdenlive cria a transição
     **Dissolver** automaticamente na sobreposição.
5. **Fundo desfocado** nos trechos de show: selecione o clipe →
   aba **Efeitos** → adicione **Desfoque** numa cópia do clipe na
   faixa de baixo esticada para preencher a tela, e o clipe normal
   por cima, sem esticar. (É o passo mais chato; se travar aqui,
   pule — sem fundo desfocado também fica bom, só corta as laterais.)
6. **Áudio contínuo:** apague o áudio dos clipes de paisagem
   (botão direito → **Desagrupar**, selecione o áudio, **Delete**) e
   coloque o áudio do show inteiro, sem cortes, na faixa **A1**,
   do começo ao fim. Ajuste o volume para não estourar
   (pico abaixo de −3 dB no medidor).
7. **Texto:** **Projeto → Adicionar clipe de título**, escreva
   `Ali que está o ouro`, fonte grande e negrito, no topo.
   Arraste para a faixa acima de tudo, do início ao fim.
   Outro título no final: `Segue para mais nostalgia` (4s).
8. **Exportar:** **Projeto → Renderizar** → perfil **MP4**,
   720×1280 → **Renderizar para arquivo**. Salve em
   `~/Videos/FenixEditor/Exportados`.

### Opção 3B — FFmpeg (comando, o jeito que o vídeo foi feito)

Para quem quer repetir a receita sem montar na mão. A ideia:

1. Corte os trechos com `-ss` (início) e `-t` (duração).
2. Em cada trecho, monte o fundo desfocado:
   copie o vídeo, amplie para 720×1280, desfoque (`boxblur`),
   e sobreponha o vídeo normal centralizado (`overlay`).
3. Junte tudo com `xfade=transition=fade:duration=0.8` entre os
   trechos e `acrossfade` no áudio — ou, mais simples, use só o
   áudio do show inteiro por baixo, com `loudnorm` para não estourar.
4. Texto com `drawtext` no topo e a chamada nos últimos 4s
   (`enable='gte(t,58)'`).
5. Saída: `-c:v libx264 -c:a aac -r 30 show-com-transicoes.mp4`.

Exemplo de um trecho com fundo desfocado (troque os tempos):

```bash
ffmpeg -ss 00:08 -t 13 -i show.mp4 -filter_complex \
"[0:v]split[a][b];\
 [a]scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,boxblur=20:2[bg];\
 [b]scale=720:-2[fg];\
 [bg][fg]overlay=(W-w)/2:(H-h)/2,fps=30,format=yuv420p[v]" \
-map "[v]" -map 0:a trecho1.mp4
```

Repita para cada trecho da receita e junte com `xfade`. Se quiser,
peça para eu gerar o comando completo com os tempos dos seus vídeos —
é só mandar os dois arquivos.

---

## Erros comuns (e como sair deles)

| Problema | Causa provável | Saída |
|---|---|---|
| Escolhi na galeria e voltou vazio | Cache antigo do editor | Feche e reabra o editor uma vez; use o botão dourado **todos os arquivos** |
| Rosto cortado nas laterais | Vídeo quase quadrado em tela vertical | Diminua o zoom do clipe e ajuste o enquadramento; no Mint, fundo desfocado (Caminho 3) |
| Música corta nas paisagens | Áudio preso a cada clipe | Corte o show na batida; ou áudio contínuo no Kdenlive/FFmpeg |
| Exportação parou no meio | Aba fechada ou celular bloqueou | Exporte de novo e deixe a tela ligada até 100% |
| Arquivo saiu `.webm`, não `.mp4` | Navegador não confirmou H.264/AAC | Normal: TikTok/YouTube/Instagram aceitam; no Mint, FFmpeg gera MP4 |
| Vídeo final muito longo | Trechos de show grandes demais | Mire 60–65s no total; paisagem no máximo 4s |
| Texto some ou fica pequeno | Tempo/posição do texto | Barra **Texto**: posição em cima, tamanho grande, arraste na prévia |

---

## Resumo de bolso

```
Preset Achados → importar show + paisagens → cortar 4 shows (~13s)
e 4 paisagens (3–4s) → intercalar → Fade em tudo → texto no topo
→ CTA 4s no fim → assistir inteiro → exportar 720×1280 até 100%
```

O segredo não é o efeito: é **trocar de imagem a cada 10–15s com a
música nunca parando**. Ali que está o ouro. 🔥
