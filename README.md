# Fênix Editor

Editor de vídeo pessoal, original e 100% local no navegador: sem conta, sem anúncios e sem marca d'água. Feito para o fluxo do Ivan em TikTok, YouTube, Instagram, aulas de português e resumos.

**Usar:** https://fenix-editor-sable.vercel.app

## Recursos

- Projetos 9:16, 16:9, 1:1 e 4:5, presets pessoais e "Meu padrão" salvo no aparelho
- Importar vídeos e fotos da galeria, câmera ou arquivos; timeline com playhead, alças, zoom e faixas
- Cortar, dividir, duplicar, reordenar, velocidade, giro, enquadramento, filtros e ajustes
- Música, narração, forma de onda, fade e volume por clipe
- Texto arrastável, legendas SRT/VTT com destaque, abertura, encerramento e chamada para ação
- **Múltiplas faixas (v21, branch develop):** sobreposição de vídeo/imagem, áudios extras e textos extras em faixas independentes, posicionados livremente no tempo, com posição, tamanho, opacidade e volume próprios; projetos antigos migram sem perder ajustes
- Cortes de cena e remoção de silêncios, com detecção automática no navegador
- Capa PNG, projeto portátil `projeto.json` e PWA instalável/offline
- Exportação com porcentagem, etapa e tempo estimado; MP4 H.264/AAC quando o navegador confirma, senão WebM com extensão correta

## Laboratório de IA

A pasta `kaggle/` traz notebooks e scripts para transcrição (Whisper → SRT), detecção de cenas e remoção de silêncios. O Kaggle é oficina de IA, não servidor do editor.

## Limites honestos

A exportação web acontece em tempo real e depende do navegador; Chrome/Android e computador funcionam melhor. Rascunhos guardam ajustes, não os vídeos pesados: ao trocar de aparelho, reconecte os arquivos pelo nome.

> Snapshot inicial em texto/código. Ícones PNG, capturas, vídeos de teste e mídia pessoal não foram incluídos neste envio.

## Ícones e cache offline

Os ícones PNG (`icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png`) existem e respondem HTTP 200 na versão publicada na Vercel, mas a integração de envio usada para este repositório só aceita arquivos de texto UTF-8, então eles não entraram aqui. Desde a v20 o `sw.js` guarda o cache arquivo a arquivo (`Promise.allSettled`): se um ícone ou notebook faltar, a instalação do Service Worker não é cancelada e o restante continua offline.

## MVP Short automático gratuito

Tela inicial simples para criar Short de 30/45/60s com roteiro local editável, cenas automáticas, legenda destacada e frase final. Sem login, assinatura, backend ou chave nesta fase. Veja `PLANO-MVP-CUSTO-ZERO.md`.
