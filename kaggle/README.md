# Fênix Editor — laboratório Kaggle (IA)

O editor roda **local** (navegador/celular). O Kaggle é só a **oficina de IA**:
treinar, testar e preparar modelos — **não é servidor do editor**, não hospeda
a tela, não recebe vídeo de usuário em produção e as sessões encerram.

## Primeira IA: legendas automáticas

Fluxo completo, já funcionando por arquivo:

```
Vídeo (celular/computador)
  -> Kaggle: notebook transcreve com Whisper (GPU só nesta etapa)
  -> arquivo .srt baixado
  -> Fênix Editor: seção Legendas -> Importar .srt
  -> ajustar texto/tempos/estilo na faixa LEGENDA da linha do tempo
  -> Exportar vídeo (legenda queimada) e/ou Exportar legendas (.srt)
```

## Arquivos

- `01-transcrever-whisper.ipynb` — notebook pronto para subir no Kaggle:
  instala o Whisper, transcreve o arquivo que você enviar e gera o `.srt`.
- `transcrever_whisper.py` — o mesmo passo em script, para rodar em
  qualquer lugar: `python transcrever_whisper.py video.mp4 --modelo small --idioma pt`

## Como usar no Kaggle (quando Ivan pedir — nada roda sozinho)

1. Criar notebook novo no Kaggle e subir `01-transcrever-whisper.ipynb`.
2. Ligar a GPU **só** para a transcrição (Settings -> Accelerator -> GPU).
3. Enviar o vídeo/áudio curto de teste como dataset ou upload do notebook.
4. Rodar as células, baixar o `.srt` gerado.
5. **Encerrar a sessão** ao terminar (sessão ociosa consome cota).
6. Importar o `.srt` no Fênix Editor e conferir/editar as legendas.

## Economia de GPU (cota ~30h/semana)

- Modelo menor primeiro: `tiny`/`base` para testar, `small` para valer;
  `medium`/`large-v3` só se a qualidade exigir.
- Trechos curtos e baixa resolução nos testes; lote depois de validar.
- GPU só para IA (transcrição, remoção de fundo, detecção de cenas).
  Corte, timeline, exportação e FFmpeg simples são CPU — não gastar GPU.
- Salvar resultado (`.srt`/checkpoint) e encerrar a sessão; nada de
  sessões simultâneas esquecidas.

## Próximos passos de IA (nesta ordem)

1. **Legendas automáticas** — este laboratório (Whisper -> .srt -> editor). ✅ preparado
2. Detecção de cenas / melhores trechos (cortes curtos automáticos).
3. Remoção de fundo (modelo aberto, ex.: rembg) testada aqui, depois
   modelo leve (TFLite/ONNX) dentro do app.
4. Recorte automático para 9:16 seguindo o rosto.
5. Melhoria de áudio / separação voz e música.

Regra: modelo nasce e é testado no Kaggle; o editor final funciona sem
depender do Kaggle para edição básica.

## Segunda IA: detector de cenas (pronto, sem treinar, sem GPU)

Fluxo completo, já funcionando por arquivo:

```
Vídeo -> Kaggle (CPU, GPU DESLIGADA) ou qualquer máquina:
         detectar_cenas.py (FFmpeg) detecta mudanças de cena
      -> arquivo cortes.json baixado
      -> Fênix Editor: selecionar o clipe -> Cortes de cena (IA)
         -> Importar cortes.json -> resumo + confirmação
      -> clipe dividido automaticamente nos tempos de cena (dá para desfazer)
```

- `02-detector-cenas.ipynb` — notebook pronto para subir no Kaggle.
  **Não ligue o acelerador**: detecção por FFmpeg é CPU e leva segundos.
- `detectar_cenas.py` — o mesmo passo em script, em qualquer lugar:
  `python detectar_cenas.py meu-video.mp4` (opcional `--limiar 0.3`
  para mais cortes; `--metodo pyscenedetect` se instalar o PySceneDetect).

Formato do `cortes.json` (tempos em segundos do vídeo original):

```json
{"formato": "fenix-cortes", "versao": 1, "video": "meu-video.mp4",
 "duracao": 12.3, "cortes": [2.5, 5.0, 8.2]}
```

O editor também aceita lista pura `[2.5, 5.0]`, `{"cortes":[{"tempo":2.5}]}`
e `{"cenas":[{"inicio":0,"fim":2.5},{"inicio":2.5,"fim":5}]}` — e exporta
os cortes atuais do clipe selecionado no formato acima
(botão "Exportar cortes.json").

Limite honesto: o FFmpeg compara brilho/diferença entre quadros; cenas
vizinhas com brilho muito parecido podem passar batido. Ajustar o
`--limiar` resolve a maioria; PySceneDetect é o plano B.

### E treinar um classificador de cenas?

Só depois, e só se houver necessidade real. A estrutura de treinamento
(dataset -> GPU -> fine-tuning -> checkpoint -> ONNX/TFLite -> app) está
correta como mapa, mas treinar do zero ou fine-tunar um EfficientNet para
dizer "a cena mudou" é gastar GPU e semanas para refazer o que o detector
pronto já faz hoje. Treino faria sentido para a pergunta seguinte —
**classificar o tipo de cada trecho** (ação, diálogo, paisagem, silêncio)
e sugerir os melhores momentos — e aí os pré-requisitos são:

1. Dataset rotulado de verdade: frames/trechos dos vídeos do Ivan
   marcados à mão por classe (centenas por classe, no mínimo), dividido
   em treino/validação/teste sem vazar o teste para ajuste.
2. Fine-tuning de modelo pré-treinado (não do zero), com checkpoint a
   cada época em `/kaggle/working/modelos/` e avaliação além da acurácia
   (precisão/recall/F1, exemplos errados, tempo de inferência no celular).
3. Exportação ONNX ou TFLite e teste em aparelho real antes de virar
   função do editor.

Ordem certa: detector pronto agora (cortes automáticos funcionando),
legendas Whisper já preparadas, e classificador treinado só quando
existir dataset rotulado e uma função clara esperando por ele.

## Terceira ferramenta: remover silêncios (pronto, sem treinar, sem GPU)

Fluxo completo, já funcionando por arquivo:

```
Vídeo -> Mint ou Kaggle (CPU, GPU DESLIGADA):
         detectar_silencios.py (FFmpeg silencedetect) marca os trechos quietos
      -> arquivo silencios.json baixado
      -> Fênix Editor: selecionar o clipe -> Remover silêncios
         -> Importar silencios.json -> resumo + confirmação
      -> trechos silenciosos saem e o resto junta (dá para desfazer)
```

- `03-remover-silencios.ipynb` — notebook pronto para subir no Kaggle.
  **Não ligue o acelerador**: silencedetect é CPU e leva segundos.
- `detectar_silencios.py` — o mesmo passo em script, em qualquer lugar
  (inclusive direto no Mint): `python3 detectar_silencios.py meu-video.mp4`
  (opcional `--limiar-db -30` para pausa suave, `--duracao-min 0.8`,
  `--margem 0.12` de folga em cada ponta).

Formato do `silencios.json` (tempos em segundos do vídeo original):

```json
{"formato": "fenix-silencios", "versao": 1, "video": "meu-video.mp4",
 "duracao": 62.4,
 "parametros": {"limiarDb": -35, "duracaoMin": 0.6, "margem": 0.1},
 "silencios": [{"inicio": 3.2, "fim": 5.8}]}
```

O editor também aceita `{"silences":[{"start":3.2,"end":5.8}]}` e lista
pura `[[3.2,5.8]]`. No editor ainda há uma folga ajustável aplicada na
importação, para a fala não cortar seca.

Limites honestos: música de fundo baixa pode ser lida como fala (não
corta) e fala sussurrada como silêncio (corta) — ajustar `--limiar-db`
e conferir o resumo antes de confirmar. Legendas `.srt` já importadas
não se reajustam sozinhas depois do corte: gerar a legenda depois de
remover os silêncios, ou ajustar os tempos no editor.
