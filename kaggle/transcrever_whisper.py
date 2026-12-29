#!/usr/bin/env python3
"""
Fênix Editor — laboratório Kaggle: transcrição com Whisper -> .srt

Uso no Kaggle (notebook) ou em qualquer máquina com Python:
    pip install -q openai-whisper
    python transcrever_whisper.py meu-video.mp4 --modelo small --idioma pt

Gera "meu-video.srt" no mesmo formato que o Fênix Editor importa
(botão "Importar .srt" na seção Legendas).

Economia de GPU: use o menor modelo que der conta (tiny/base/small),
trechos curtos para testar, e encerre a sessão do Kaggle ao terminar.
O Kaggle é laboratório de IA — não é servidor do editor.
"""
import argparse
import pathlib
import sys


def sec_to_srt_time(s: float) -> str:
    s = max(0.0, float(s))
    h = int(s // 3600)
    mi = int((s % 3600) // 60)
    se = int(s % 60)
    ms = int(round((s - int(s)) * 1000))
    if ms == 1000:  # arredondamento estourou o segundo
        se, ms = se + 1, 0
    return f"{h:02d}:{mi:02d}:{se:02d},{ms:03d}"


def segments_to_srt(segments) -> str:
    """Converte segmentos do Whisper (start/end/text) em texto .srt."""
    blocks = []
    n = 0
    for seg in segments:
        text = str(seg.get("text", "")).strip()
        start, end = float(seg.get("start", 0)), float(seg.get("end", 0))
        if not text or end <= start:
            continue
        n += 1
        blocks.append(f"{n}\n{sec_to_srt_time(start)} --> {sec_to_srt_time(end)}\n{text}\n")
    return "\n".join(blocks)


def main() -> int:
    ap = argparse.ArgumentParser(description="Transcreve vídeo/áudio com Whisper e gera .srt para o Fênix Editor")
    ap.add_argument("arquivo", help="vídeo ou áudio de entrada (mp4, mp3, wav, m4a...)")
    ap.add_argument("--modelo", default="small",
                    choices=["tiny", "base", "small", "medium", "large-v3"],
                    help="tamanho do modelo Whisper (padrão: small; menor = menos GPU)")
    ap.add_argument("--idioma", default="pt", help="idioma da fala (padrão: pt)")
    ap.add_argument("--saida", default=None, help="arquivo .srt de saída (padrão: mesmo nome da entrada)")
    args = ap.parse_args()

    entrada = pathlib.Path(args.arquivo)
    if not entrada.exists():
        print(f"Arquivo não encontrado: {entrada}", file=sys.stderr)
        return 1
    saida = pathlib.Path(args.saida) if args.saida else entrada.with_suffix(".srt")

    try:
        import whisper  # openai-whisper
    except ImportError:
        print("Instale primeiro:  pip install -q openai-whisper", file=sys.stderr)
        return 1

    print(f"Carregando modelo Whisper '{args.modelo}'...")
    model = whisper.load_model(args.modelo)
    print(f"Transcrevendo {entrada.name} (idioma={args.idioma})...")
    result = model.transcribe(str(entrada), language=args.idioma, fp16=False)

    srt = segments_to_srt(result.get("segments", []))
    if not srt.strip():
        print("Nenhuma fala detectada; .srt não gerado.", file=sys.stderr)
        return 1
    saida.write_text(srt, encoding="utf-8")
    print(f"Pronto: {saida} ({srt.count('-->')} legendas)")
    print("Agora importe esse .srt no Fênix Editor, seção Legendas -> Importar .srt")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
