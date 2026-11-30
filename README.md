# Clarice & Alberti — Nosso pequeno universo

Uma experiência romântica em React, Tailwind CSS e Framer Motion, com cinco capítulos e um final interativo.

## Executar

```sh
npm install
npm run dev
```

`npm run build` gera o site estático em `dist/`. `npm run preview` serve a versão de produção. `npm test` verifica os fluxos de interação em um DOM simulado.

## Música

A trilha usa o clipe oficial de **I Really Want to Stay at Your House**, no canal de Cyberpunk 2077: https://www.youtube.com/watch?v=KvMY1uzSC1E. O player permanece montado entre os capítulos, tem controle de pausa, reprodução em loop e entrada suave de volume. Ele fica visível enquanto a música é reproduzida. O navegador pode exigir mais um toque no play, e o YouTube pode mostrar anúncios ou bloquear reprodução dependendo da região ou conexão.

Nenhum MP3 da gravação comercial foi baixado ou redistribuído. A faixa está disponível para compra no Bandcamp oficial: https://cyberpunk2077.bandcamp.com/track/i-really-want-to-stay-at-your-house. Comprar a faixa não concede automaticamente uma licença de redistribuição pública.

É possível escolher um arquivo autorizado nas opções do player. Ele fica no IndexedDB deste navegador e não é enviado a servidores. Para incluir um áudio cuja utilização no site você tenha autorizado, coloque-o em `public/audio/our-song.mp3` e altere `src` em `public/audio/config.json` para `/audio/our-song.mp3`. Esse modo substitui o player do YouTube.

## Data do namoro

O primeiro clique em **SIMMMM!** grava o instante na chave `clarice-alberti:our-beginning:v3` do localStorage. A resposta salva na versão inicial de teste é ignorada após a reinicialização solicitada. A data permanece nas próximas visitas ao mesmo navegador. Rever a história preserva o instante original. A data não é compartilhada entre dispositivos; limpar os dados do navegador remove esse registro. Se o armazenamento estiver bloqueado, o contador funciona durante a visita e informa que não foi salvo.

## Acessibilidade e desempenho

- Fluxo adaptado a telas de 320 px em diante.
- Textos principais com 17–18 px, botões com 16 px, contraste reforçado e cartões em duas colunas no desktop e uma no celular. A fonte Manrope é usada na leitura; os títulos mantêm a fonte romântica com peso maior.
- Navegação por teclado, foco visível, diálogos com retenção de foco e fechamento por Escape.
- `prefers-reduced-motion`, texto completo disponível ao leitor de tela e opção de pular a digitação.
- Canvas com densidade limitada e pausa quando a aba fica oculta.
- Arte local otimizada em WebP.

## Arte

Primeira versão: `public/images/our-moon.webp`. A ilustração inicial foi preservada no projeto como referência da composição.

Prompt final utilizado na ferramenta integrada:

> Use case: stylized-concept. Asset type: cinematic background illustration for a romantic website, wide landscape 16:9. Create an exquisite anime-inspired scene of a young adult couple seen from behind, seated close together on the rugged surface of the Moon, gazing at a luminous blue Earth in the upper right. He has short dark hair, she has a short silvery pale lavender bob, simple futuristic dark clothing with delicate magenta and cyan rim light; two small silhouettes, tender and intimate, placed around the lower right third. A huge cratered moon horizon, distant glowing Earth with blue atmosphere, deep black-indigo star field, restrained violet nebulous mist and tiny pink cosmic dust. Elegant, atmospheric, painterly animated film background, inspired by the lunar romance of Cyberpunk Edgerunners. Strong detailed lunar landscape across the bottom 25 percent; right half carries couple and Earth. Left 50 percent mainly very dark spacious starry sky for website typography. Refined grain, realistic lunar craters, high-quality cinematic lighting, subtle rose/violet/ice blue hues, evocative and romantic. No text, no lettering, no logos, no watermarks, no UI. The sky must remain dark and airy.

### Atualização: David Martinez e Lucy

Arquivo final utilizado no site: `public/images/david-lucy-moon.webp`. A imagem foi editada com a ferramenta integrada de imagens para substituir os personagens genéricos por David Martinez e Lucy, usando as [referências oficiais da série](https://www.cyberpunk.net/en/edgerunners). É uma ilustração editada dos personagens, não um fotograma oficial.

Prompt final da edição:

> undefined

## Verificação

O desenho pessoal enviado pelo usuário está em `public/images/clarice-alberti-desenho.png`, preservado em PNG com os mesmos pixels e dimensões do original (373 × 286). Ele aparece depois dos cartões de carinho, na seção “A gente, do nosso jeitinho”, com moldura e legenda em HTML/CSS.

O build de produção e os testes de DOM devem passar antes de publicar. Os testes usam mocks dos serviços de áudio e do YouTube: eles verificam o fluxo e os controles, mas não comprovam reprodução externa. A inspeção visual em navegador não pôde ser realizada nesta sessão porque o acesso automatizado ao navegador Windows foi bloqueado pelo ambiente.

## Publicação no GitHub Pages

Endereço: https://fernandoti-wav.github.io/AlbertiLover/

Repositório: https://github.com/FernandoTi-wav/AlbertiLover

O workflow em `.github/workflows/pages.yml` instala as dependências, executa os testes, gera `dist/` e publica no Pages a cada push para `main`. Os caminhos do build são relativos, para que imagens, favicon e a configuração de áudio funcionem também dentro de `/AlbertiLover/`.

Para verificar os arquivos publicados:

```sh
node scripts/check-deployment.mjs https://fernandoti-wav.github.io/AlbertiLover/
```

## Publicação anterior na Vercel

Endereço de produção: https://clarice-alberti-nosso-universo.vercel.app

Projeto `clarice-alberti-nosso-universo`, na equipe FernandoTI. A publicação utiliza os seis arquivos do build estático. Os identificadores locais estão em `.vercel/`, ignorados pelo Git, e `vercel.json` configura futuras publicações a partir do código-fonte Vite.

Para verificar o acesso sem login e comparar os arquivos publicados com o build local:

```sh
node scripts/check-deployment.mjs https://clarice-alberti-nosso-universo.vercel.app
```
