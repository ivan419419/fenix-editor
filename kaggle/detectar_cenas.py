#!/usr/bin/env python3
"""
Fênix Editor — laboratório Kaggle: detector de cenas -> cortes.json

Método PRONTO, sem treinar nada e sem GPU:
  - padrão: FFmpeg (filtro select='gt(scene,limiar)') — roda em CPU em
    qualquer lugar, inclusive numa sessão Kaggle SEM acelerador;
  - opcional: PySceneDetect (--metodo pyscenedetect), se estiver instalado.

Uso:
    python detectar_cenas.py meu-video.mp4
    python detectar_cenas.py meu-video.mp4 --limiar 0.35
    python detectar_cenas.py meu-video.mp4 --metodo pyscenedetect

Gera "cortes.json" no formato que o Fênix Editor importa
(seção "Cortes de cena (IA)" -> Importar cortes.json):

    {"formato": "fenix-cortes", "versao": 1, "video": "meu-video.mp4",
     "duracao": 12.3, "cortes": [2.5, 5.0, 8.2]}

Tempos em segundos do vídeo original, um por mudança de cena.
O editor pede confirmação com o resumo e divide o clipe nesses tempos.

Por que não treinar um classificador agora: treinar exige dataset
rotulado (frames marcados como ação/diálogo/paisagem...), fine-tuning,
checkpoint e conversão ONNX/TFLite — semanas de trabalho e GPU para um
resultado que o detector pronto já entrega hoje para "onde a cena muda".
Treino só faria sentido depois, para classificar o TIPO de cada trecho
(sugerir melhores momentos), com dados reais dos vídeos do Ivan.
Ver README.md desta pasta.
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


def cortes_ffmpeg(entrada: pathlib.Path, limiar: float):
    """FFmpeg marca quadros cuja diferença para o anterior passa do limiar."""
    cmd = ["ffmpeg", "-hide_banner", "-i", str(entrada),
           "-filter:v", f"select='gt(scene,{limiar})',metadata=print",
           "-f", "null", "-"]
    proc = subprocess.run(cmd, capture_output=True, text=True)
    tempos = [float(t) for t in
              re.findall(r"pts_time:([0-9]+(?:\.[0-9]+)?)", proc.stderr)]
    return tempos


def cortes_pyscenedetect(entrada: pathlib.Path, limiar: float):
    try:
        from scenedetect import SceneManager, open_video
        from scenedetect.detectors import ContentDetector
    except ImportError:
        print("PySceneDetect não instalado:  pip install -q scenedetect[opencv]\n"
              "Ou use o método padrão (ffmpeg), que não precisa instalar nada.",
              file=sys.stderr)
        raise SystemExit(1)
    video = open_video(str(entrada))
    manager = SceneManager()
    # limiar do editor (0..1) -> threshold do ContentDetector (padrão ~27)
    manager.add_detector(ContentDetector(threshold=max(10.0, limiar * 60)))
    manager.detect_scenes(video)
    cenas = manager.get_scene_list()
    return [round(inicio.get_seconds(), 3) for inicio, _fim in cenas[1:]]


def limpar(tempos, duracao):
    """Ordena, tira duplicados próximos e tempos colados nas pontas."""
    saida = []
    for t in sorted(float(t) for t in tempos):
        if t <= 0.1:
            continue
        if duracao and t >= duracao - 0.1:
            continue
        if saida and t - saida[-1] <= 0.05:
            continue
        saida.append(round(t, 3))
    return saida


def montar_cortes_json(nome_video: str, duracao, cortes) -> dict:
    return {"formato": "fenix-cortes", "versao": 1, "video": nome_video,
            "duracao": duracao, "cortes": cortes}


def main() -> int:
    ap = argparse.ArgumentParser(
        description="Detecta mudanças de cena (sem treinar, sem GPU) e gera cortes.json para o Fênix Editor")
    ap.add_argument("arquivo", help="vídeo de entrada (mp4, mov, mkv...)")
    ap.add_argument("--limiar", type=float, default=0.4,
                    help="sensibilidade 0..1 (padrão 0.4; menor = mais cortes, maior = só mudanças fortes)")
    ap.add_argument("--metodo", default="ffmpeg", choices=["ffmpeg", "pyscenedetect"],
                    help="ffmpeg (padrão, nada para instalar) ou pyscenedetect")
    ap.add_argument("--saida", default="cortes.json", help="arquivo de saída (padrão: cortes.json)")
    args = ap.parse_args()

    entrada = pathlib.Path(args.arquivo)
    if not entrada.exists():
        print(f"Arquivo não encontrado: {entrada}", file=sys.stderr)
        return 1
    if not 0 < args.limiar < 1:
        print("--limiar precisa ficar entre 0 e 1 (ex.: 0.4)", file=sys.stderr)
        return 1

    duracao = duracao_ffprobe(entrada)
    print(f"Detectando cenas em {entrada.name} (método {args.metodo}, limiar {args.limiar}, CPU, sem GPU)...")
    tempos = (cortes_ffmpeg(entrada, args.limiar) if args.metodo == "ffmpeg"
              else cortes_pyscenedetect(entrada, args.limiar))
    cortes = limpar(tempos, duracao)

    saida = pathlib.Path(args.saida)
    saida.write_text(json.dumps(
        montar_cortes_json(entrada.name, duracao, cortes),
        ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Pronto: {saida} com {len(cortes)} corte(s)"
          + (f" em {', '.join(f'{t:.1f}s' for t in cortes)}" if cortes else
             " — nenhuma mudança de cena passou do limiar; tente --limiar 0.3"))
    print("Agora importe esse cortes.json no Fênix Editor, seção "
          "“Cortes de cena (IA)” -> Importar cortes.json, com o clipe selecionado.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
