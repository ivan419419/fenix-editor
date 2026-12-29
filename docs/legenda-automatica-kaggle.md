# Legenda automática via Kaggle — especificação (engenharia pela funcionalidade)

Recurso recriado observando o comportamento desejado, sem copiar código,
tela ou texto de outro editor.

## Entrada → Ação → Saída

- **Entrada:** Ivan cadastra o token do Kaggle uma única vez e escolhe o
  áudio/vídeo da narração no Fênix.
- **Ação:** o Fênix prepara o pacote (áudio renomeado `fenix-narracao.*`,
  caderno `fenix-legenda-whisper.ipynb`, instruções). No Kaggle dele, o
  caderno roda o Whisper (modelo aberto) em pt-BR e gera `.srt`/`.vtt`.
- **Saída:** Ivan importa o resultado no Fênix e as legendas entram direto
  na faixa LEGENDA editável, na prévia e na exportação.

## Arquitetura

- Editor leve e local (Android e Linux Mint, mesma base): edição, prévia,
  cadastro e importação.
- Trabalho pesado no Kaggle do Ivan: transcrição com GPU (30h/semana).
- Token guardado só no aparelho (`localStorage` do navegador/PWA), nunca no
  código, no projeto ou em outro servidor; só é enviado à API do Kaggle no
  teste de conexão. Abrir o app não pede conta nem senha.

## Limites honestos

- A API do Kaggle não libera CORS para o navegador disparar upload e
  execução direto; por isso há **um toque** dele no Kaggle (subir o pacote e
  Run All). Não fingimos automação que não existe.
- Sessão do Kaggle tem teto de horas; o arquivo sobe e desce, e fica
  temporariamente nos servidores do Kaggle — nada de material sensível.
- Se o token vencer ou for revogado, o Fênix avisa e pede um novo uma vez.
- Trocar de aparelho ou limpar os dados do app exige cadastrar de novo uma vez.
