#!/usr/bin/env python3
"""
Fênix Editor — laboratório: detector de silêncios -> silencios.json

Método PRONTO, sem treinar nada e sem GPU: FFmpeg `silencedetect`
marca os trechos em que o áudio fica abaixo do limiar por tempo
suficiente. Roda em CPU em qualquer lugar: Linux Mint, Kaggle SEM
acelerador, ou qualquer máquina com ffmpeg instalado.

Uso:
    python detectar_silencios.py meu-video.mp4
    python detectar_silencios.py meu-video.mp4 --limiar-db -35 --duracao-min 0.6
    python detectar_silencios.py aula.mp4 --margem 0.12

Gera "silencios.json" no formato que o Fênix Editor importa
(seção "Remover silêncios" -> Importar silencios.json):

    {"formato": "fenix-silencios", "versao": 1, "video": "meu-video.mp4",
     "duracao": 62.4,
     "parametros": {"limiarDb": -35, "duracaoMin": 0.6, "margem": 0.1},
     "silencios": [{"inicio": 3.2, "fim": 5.8}, {"inicio": 20.0, "fim": 21.4}]}

Tempos em segundos do vídeo original. O editor mostra o resumo
(quantos trechos, quantos segundos saem), pede confirmação e remove
os trechos silenciosos do clipe selecionado, juntando o que sobra.
Dá para desfazer no editor (↩).

Ajustes:
  --limiar-db    volume abaixo do qual é silêncio (padrão -35 dB;
                 -30 pega pausas mais suaves, -40 só silêncio fundo)
  --duracao-min  silêncio mínimo para contar (padrão 0.6s; respiração
                 curta entre frases não é removida)
  --margem       folga mantida em cada ponta do silêncio (padrão 0.1s),
                 para a fala não ficar cortada seca
"""
import argparse
import json
import pathlib
import re
import subprocess
import sys


def duracao_ffprobe(entrada: pathlib.Path):
    try:
        out = subprocess.run(
            ["ffprobe", "-v", "error", "-show_entries", "format=duration",
             "-of", "csv=p=0", str(entrada)],
            capture_output=True, text=True, timeout=60)
        return round(float(out.stdout.strip()), 3)
    except Exception:
        return None


def silencios_ffmpeg(entrada: pathlib.Path, limiar_db: float, duracao_min: float):
    """FFmpeg silencedetect: silence_start/silence_end no stderr."""
    cmd = ["ffmpeg", "-hide_banner", "-i", str(entrada),
           "-af", f"silencedetect=noise={limiar_db}dB:d={duracao_min}",
           "-f", "null", "-"]
    proc = subprocess.run(cmd, capture_output=True, text=True)
    pares = []
    inicio = None
    for linha in proc.stderr.splitlines():
        m = re.search(r"silence_start:\s*([0-9]+(?:\.[0-9]+)?)", linha)
        if m:
            inicio = float(m.group(1))
            continue
        m = re.search(r"silence_end:\s*([0-9]+(?:\.[0-9]+)?)", linha)
        if m and inicio is not None:
            pares.append((inicio, float(m.group(1))))
            inicio = None
    # silêncio que vai até o fim do arquivo pode vir sem silence_end
    return pares, inicio


def limpar(pares, inicio_aberto, duracao, margem):
    """Fecha silêncio aberto no fim, aplica a folga e tira restos curtos."""
    brutos = list(pares)
    if inicio_aberto is not None and duracao:
        brutos.append((inicio_aberto, duracao))
    saida = []
    for ini, fim in sorted(brutos):
        ini = max(0.0, ini + margem)
        fim = fim - margem
        if duracao:
            fim = min(fim, duracao)
        if fim - ini < 0.15:  # resto curto demais: não vale cortar
            continue
        if saida and ini <= saida[-1]["fim"] + 0.05:  # funde vizinhos
            saida[-1]["fim"] = round(max(saida[-1]["fim"], fim), 3)
            continue
        saida.append({"inicio": round(ini, 3), "fim": round(fim, 3)})
    return saida


def montar_silencios_json(nome_video, duracao, parametros, silencios) -> dict:
    return {"formato": "fenix-silencios", "versao": 1, "video": nome_video,
            "duracao": duracao, "parametros": parametros,
            "silencios": silencios}


def main() -> int:
    ap = argparse.ArgumentParser(
        description="Detecta silêncios (FFmpeg, CPU, sem GPU) e gera silencios.json para o Fênix Editor")
    ap.add_argument("arquivo", help="vídeo/áudio de entrada (mp4, mov, mp3, wav...)")
    ap.add_argument("--limiar-db", type=float, default=-35.0,
                    help="volume do silêncio em dB (padrão -35; -30 pega pausa suave, -40 só silêncio fundo)")
    ap.add_argument("--duracao-min", type=float, default=0.6,
                    help="silêncio mínimo em segundos (padrão 0.6)")
    ap.add_argument("--margem", type=float, default=0.1,
                    help="folga mantida em cada ponta, em segundos (padrão 0.1)")
    ap.add_argument("--saida", default="silencios.json",
                    help="arquivo de saída (padrão: silencios.json)")
    args = ap.parse_args()

    entrada = pathlib.Path(args.arquivo)
    if not entrada.exists():
        print(f"Arquivo não encontrado: {entrada}", file=sys.stderr)
        return 1
    if not -80 <= args.limiar_db < 0:
        print("--limiar-db precisa ser negativo (ex.: -35)", file=sys.stderr)
        return 1
    if args.duracao_min <= 0 or args.margem < 0:
        print("--duracao-min precisa ser maior que 0 e --margem não pode ser negativa",
              file=sys.stderr)
        return 1

    duracao = duracao_ffprobe(entrada)
    print(f"Detectando silêncios em {entrada.name} "
          f"(limiar {args.limiar_db:g} dB, mínimo {args.duracao_min:g}s, "
          f"folga {args.margem:g}s, CPU, sem GPU)...")
    pares, aberto = silencios_ffmpeg(entrada, args.limiar_db, args.duracao_min)
    silencios = limpar(pares, aberto, duracao, args.margem)
    total = round(sum(s["fim"] - s["inicio"] for s in silencios), 1)

    saida = pathlib.Path(args.saida)
    saida.write_text(json.dumps(
        montar_silencios_json(
            entrada.name, duracao,
            {"limiarDb": args.limiar_db, "duracaoMin": args.duracao_min,
             "margem": args.margem},
            silencios),
        ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Pronto: {saida} com {len(silencios)} trecho(s) silencioso(s)"
          + (f" somando {total:g}s" if silencios else
             " — nenhum silêncio passou do limiar; tente --limiar-db -30"))
    for s in silencios:
        print(f"  silêncio {s['inicio']:.1f}s -> {s['fim']:.1f}s")
    print("Agora importe esse silencios.json no Fênix Editor, seção "
          "“Remover silêncios” -> Importar silencios.json, com o clipe selecionado.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
