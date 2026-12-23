<div align="center">

<img src="docs/screenshots/cover.png" alt="PES KitLab: cria equipamentos de futebol em 3D, prontos para o jogo" width="100%">

**Cria equipamentos de futebol com pré-visualização 3D e exporta-os direto para o jogo.**<br>
App portátil para Windows para o SP Football Life 2027 (base PES 2021) e o kit-server do Sider.

<a href="https://github.com/bacoinz/PES-KitLab/releases/latest"><img src="https://img.shields.io/github/v/release/bacoinz/PES-KitLab?style=flat-square&label=download&color=22c55e&labelColor=16161d" alt="Última versão"></a> <a href="LICENSE.md"><img src="https://img.shields.io/badge/licen%C3%A7a-PolyForm%20Noncommercial-22c55e?style=flat-square&labelColor=16161d" alt="Licença: PolyForm Noncommercial"></a> <img src="https://img.shields.io/badge/Windows-port%C3%A1til-22c55e?style=flat-square&logo=windows&logoColor=white&labelColor=16161d" alt="Windows portátil"> <img src="https://img.shields.io/badge/Tauri%202-Rust%20%C2%B7%20React%20%C2%B7%20three.js-22c55e?style=flat-square&logo=tauri&logoColor=white&labelColor=16161d" alt="Tauri 2, Rust, React, three.js"> <img src="https://img.shields.io/badge/interface-PT%20%C2%B7%20EN%20%C2%B7%20ES%20%C2%B7%20FR%20%C2%B7%20DE%20%C2%B7%20IT-22c55e?style=flat-square&labelColor=16161d" alt="Interface: português, inglês, espanhol, francês, alemão, italiano"> <a href="https://ko-fi.com/bacoinz"><img src="https://img.shields.io/badge/Ko--fi-apoiar%20o%20PES%20KitLab-22c55e?style=flat-square&logo=kofi&logoColor=white&labelColor=16161d" alt="Apoiar o PES KitLab no Ko-fi"></a> <a href="https://github.com/sponsors/bacoinz"><img src="https://img.shields.io/badge/Sponsor-no%20GitHub-22c55e?style=flat-square&logo=githubsponsors&logoColor=white&labelColor=16161d" alt="Patrocinar no GitHub"></a> <a href="https://discord.gg/Y9vFzueQWw"><img src="https://img.shields.io/badge/Discord-entrar%20no%20servidor-22c55e?style=flat-square&logo=discord&logoColor=white&labelColor=16161d" alt="Entrar no Discord do PES KitLab"></a>

[Descarregar](https://github.com/bacoinz/PES-KitLab/releases/latest) · [O que faz](#o-que-faz) · [Como usar](#como-usar) · [Compilar](#compilar) · [Changelog](CHANGELOG.md) · [🇬🇧 English](README.md)

</div>

> [!NOTE]
> **A interface está escrita em português de Portugal e traduzida para inglês, espanhol, francês, alemão e italiano.** No primeiro arranque segue a língua do teu Windows (inglês se não for uma destas); muda-a em Definições → Geral.

## Porquê o PES KitLab

Fazer um equipamento para o jogo costuma ser editar uma textura de 2048×2048 num editor de imagem, adivinhar onde cai cada costura no modelo 3D, converter para FTEX e copiar ficheiros à mão.

O PES KitLab faz a cadeia toda:
- Lê as equipas do teu jogo e os kits que já têm.
- Desenhas na textura 2D ou no modelo 3D, com camadas, e vês os dois ao mesmo tempo.
- Exporta para o kit-server do Sider com um clique, e repor o original é mais um.

Escreve os seus ficheiros e as suas secções nos mapas do Sider, e o que muda pode ser reposto. A única exceção é apagar um adboard instalado, que pede confirmação e não se pode desfazer.

## Destaques da 0.7

- **Bandeiras de canto.** Um separador novo para desenhar as bandeiras de um clube ou de uma competição, copiar uma existente, vê-la a ondular em 3D e guardá-la diretamente no jogo.
- **Uma bandeira de canto por competição e clube.** Um clube pode ter a sua bandeira e usar a da competição nessa competição.
- **Bola em 3D.** Roda a bola de uma competição, ou atira-a para ficar a girar.
- **Separadores de editor.** Kits, adboards e bandeiras de canto editam-se cada um no seu separador: muda entre eles sem perder o trabalho.

## O que faz

**Editor**

- **Camadas, como num editor gráfico:** arrastar para ordenar, grupos, máscaras (uma camada, um grupo ou as mangas), cadeado, opacidade, 16 modos de mistura, desfoque, espelho, rotação, deslocamento e tamanho em todas as camadas. Histórico de anular até 300 passos.
- **Menu Designs com pré-visualizações 3D:** riscas, listas, faixas, xadrez, degradês, zigue-zague, ondas, painéis (laterais, ombros, punhos, bainhas), 133 modelos de gola e os teus gráficos e padrões.
- **Golas, mangas e painéis medidos nos modelos do jogo:** painéis de ombro até ao punho, mangas com ou sem ombros, designs de gola simétricos nas duas faces.
- **Texto, caneta vetorial, padrões (em mosaico, numa linha ou numa coluna) e imagens próprias, também na gola,** com remover fundo e logo monocromático.
- **Costuras por camada** e tecido na camisola, calções e meias, com brilho na pré-visualização 3D.
- **Seletor de cor** com paletas do kit/equipa/guardadas, transparência e conta-gotas que funciona em qualquer sítio do ecrã.
- **Importações mais limpas.** Contorna com o laço as partes a retirar de um kit importado e o preenchimento sensível ao conteúdo reconstrói-as, ou parte de outro kit do jogo.
- **Analisador: qualquer textura vira camadas editáveis.** Carrega um PNG, um FTEX ou um kit do jogo e recebes camadas reais, para juntar, recolorir e guardar na Biblioteca.
- **Gerador de padrões e variantes de cor.** Escolhe um estilo, recebes um kit completo editável e cria versões invertidas, complementares ou em tríade nos espaços livres.
- **Janela de imagem de referência** sobre a vista 3D e 2D, com conta-gotas que lê dela.

**Interface**

- Um ecrã inicial com o logo e a versão: pede a pasta do jogo só à primeira vez e depois mostra os passos do carregamento.
- Um rodapé com o repositório do GitHub, outros projetos e créditos, também no fim das Definições.
- Um botão para doar no Ko-fi no ecrã inicial e nas Definições ("Apoiar o projeto").
- **Um novo ecrã inicial: Recentes.** Fixa no topo da barra lateral, mostra as equipas que guardaste por último, cada uma com pré-visualização 3D a rodar dos primeiros kits, para voltares logo a editar.
- **Paleta de comandos (Ctrl+K)** e atalhos configuráveis, mais uma **verificação de legibilidade** de nomes e números.
- **Relatórios de erro.** Cada mensagem de erro tem um botão **Relatório de erro**, e um crash abre o seu relatório no arranque seguinte. Copia-o, guarda-o em ficheiro, envia-o no Discord ou cria um issue no GitHub. Nada é enviado sozinho.

**Logos e números**

- Emblema do clube, marca, patrocínios, logos dos calções e das meias, cada um com posição, tamanho e rotação.
- Nome e número com as fontes do jogo, do PC ou os teus conjuntos FTEX, com contorno e recolorir.
- Braçadeira de capitão, com padrão próprio e ajuste 3D.
- "Adicionar aos outros kits" e "copiar para todos os kits" em cada logo.

**Vista 3D**

- Usa os modelos de camisola, mangas e gola do próprio jogo, por dentro ou por fora dos calções, manga comprida, braçadeira.
- 12 predefinições de luz, três ambientes, fundo transparente ou com cor, guardar imagem em PNG.

**Competições & Clubes**

- Todas as competições do jogo com as suas equipas, agrupadas por país, as internacionais por confederação.
- **Por competição:** logo, badge da manga, bola, scoreboard e bandeira de canto (escolhidos entre os instalados no teu Sider), com pré-visualização. A bola também se abre em 3D.
- **Por equipa:** estádio, emblema, nome completo e curto, treinador (com foto), até 3 rivais, cores da equipa e as cores de todos os kits.
- **Repor** devolve o original; partilha as tuas escolhas num ficheiro `.kcpack`.
- Mostra o id do jogo e o id do Sider de cada competição. As taças da liga e os play-offs das ligas do mundo têm o nome da sua liga.

**Adboards**

- Todos os adboards do jogo e dos packs instalados, agrupados por país, com pré-visualização. Os que criaste têm um rebordo amarelo.
- **Novo adboard** para uma competição ou um clube: **Estático** (painéis agrupados, simétricos ou todos diferentes), **Estático com animações** ou **Vídeo**, com ou sem placard central.
- Imagens e textos em camadas em cada painel, templates PNG no tamanho exato e os tapetes no relvado ao lado das balizas.
- **Apagar** também remove adboards instalados por packs. Não se pode desfazer.
- Precisa de um pack de adboards instalado uma vez (a app guarda uma cópia dos 4 modelos de placards que usa) e do ffmpeg, que o separador pode descarregar por ti.

**Árbitros**

- Um conjunto de árbitro por competição, com cinco kits (até nove no Euro e na Liga dos Campeões da AFC).
- Mostra os kits que o jogo já tem e importa qualquer pasta de kits de árbitro.
- Encontra sozinho as pastas de kits de árbitro que instalas em `content\referee` e arruma-as na liga do nome (pelo nome da pasta, pelos ids do Sider e pela associação regional da liga). As que não encaixam vão para **Outros**, e **Geral › Kits do jogo › Pasta de kits** atribui qualquer pasta a uma competição à mão.

**Equipas e exportação**

- Lê todas as equipas do jogo (mais de mil), mostra os kits atuais e deixa editar o kit do jogo.
- A barra lateral agrupa séries e divisões regionais; **Definições › Pré-load das thumbnails** desenha antes, em segundo plano, as thumbnails dos kits de um país.
- **Geração em massa:** escolhes várias equipas e templates (45 incluídos, mais os teus) e cria todos os kits com as cores de cada equipa.
- **Kits por competição:** um kit pode ser usado só numa competição. **Verificar kits** (Definições → Exportação) encontra pastas do kit-server com problemas.
- Exporta para o kit-server com versões, repor original, zip e texturas de 512 a 4096 px.
- Avisa quando uma equipa vem de um pack cujos kits o kit-server do Sider vai desligar.
- **Biblioteca de templates.** Kits → Templates tem uma linha por marca com uma galeria 3D dos teus templates guardados e das texturas PNG. Ctrl+clique seleciona vários e define a marca de uma vez.
- **Versões de kits.** Kits com um `x` no nome da pasta (`p1x1`, `p1x2`…) aparecem como versões do kit principal, com um botão **V** nos cartões e separadores **V2**, **V3** no editor.
- **Partilha kits com ficheiros `.kitlab`.** Um ficheiro leva as camadas, cores, tecidos, números, nomes, emblema, marca e imagens. Importa-o em qualquer equipa.

**Bandeiras de canto**

- As bandeiras do pack `Stadium_CornerFlag` e as tuas, agrupadas por país e competição, os clubes por divisão.
- Camadas, emblema, desenhos, quatro feitios, costuras, tecido, cores do poste e da tampa, com pré-visualização 3D a ondular.
- **Copiar uma bandeira** de outro clube ou competição e dá-la ao clube que escolheres.
- Um clube pode ter a sua bandeira e usar a da competição numa dada competição.

## Capturas de ecrã

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/recent.png" alt="Kits recentes: as equipas guardadas por último, com pré-visualização 3D a rodar"></td>
    <td width="50%"><img src="docs/screenshots/teams.png" alt="Todas as equipas do jogo, com os kits"></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/editor-3d.png" alt="O editor com pré-visualização 3D"></td>
    <td width="50%"><img src="docs/screenshots/editor-texture.png" alt="A vista 2D da textura"></td>
  </tr>
  <tr>
    <td colspan="2"><img src="docs/screenshots/designs.png" alt="O menu Designs com pré-visualizações 3D"></td>
  </tr>
</table>

## Como usar

1. Descarrega `PES-KitLab-<versão>-portable.exe` da [última versão](https://github.com/bacoinz/PES-KitLab/releases/latest) e põe-no numa pasta onde possas escrever. Os teus dados ficam numa pasta `KitCreatorData` ao lado.
2. Abre-o e indica a pasta do jogo.
3. Escolhe uma equipa, carrega em **Criar kits** (ou **Editar kit do jogo**) e desenha.
4. Carrega em **Exportar alterações**. A app escreve os kits no kit-server do Sider (`SiderAddons\content\kits`) e acrescenta a sua secção no fim do `map.txt`.
5. Carrega em **ABRIR JOGO**.

Para as competições, abre o separador **Competições & Clubes**, escolhe uma competição ou uma equipa e muda o que quiseres: cada escolha é aplicada nas pastas do Sider quando a fazes.

Para os adboards, abre o separador **Adboards**, carrega em **Novo adboard**, escolhe para quem é e carrega em **Guardar no jogo**.

### Opcional: os pacotes de assets (marcas, gráficos, padrões)

O exe portátil começa com a biblioteca vazia. A [release v0.6.0](https://github.com/bacoinz/PES-KitLab/releases/tag/v0.6.0) tem quatro zips opcionais com cerca de 1400 ficheiros prontos a usar: 792 logos de marcas, gráficos e 1393 padrões.

1. Descarrega da [release v0.6.0](https://github.com/bacoinz/PES-KitLab/releases/tag/v0.6.0) os ficheiros `PES-KitLab-assets-*.zip` que quiseres. Cada um funciona sozinho.
2. Extrai-os para a pasta onde está o exe, para a pasta `KitCreatorData` se juntar à tua. Nada é substituído.
3. Abre o PES KitLab. Os ficheiros aparecem nas pastas `Brands`, `Graphics` e `Patterns` da biblioteca (separador Biblioteca, ou Adicionar camada → Padrão / Designs).

| Zip | Conteúdo | Tamanho |
|---|---|---|
| `assets-1-brands-graphics` | Brands e Graphics | 19 MB |
| `assets-2-patterns-teams` | Patterns / Teams | 502 MB |
| `assets-3-patterns-a` | Geometric, Abstract, Brands, Nature, Grunge | 452 MB |
| `assets-4-patterns-b` | As restantes categorias de padrões | 407 MB |

> [!IMPORTANT]
> As equipas criadas por um pack do **FL26 Mod Studio** gerado com "Kits you can edit in the game" não têm kit licenciado, e o `kits.lua` do Sider desliga o kit-server para elas ("team is unlicensed"). Gera o pack sem essa opção. O PES KitLab mostra um aviso nestas equipas.

Para voltar aos kits originais, usa "Repor original" nas versões da equipa. Só apaga o que o PES KitLab criou.

## Módulos Sider e livecpk compatíveis

O PES KitLab trabalha com estes módulos do teu `sider.ini`. Cada função só precisa do seu módulo.

| Módulo Lua | Serve para |
|---|---|
| `common\kits.lua` | Kits das equipas e por competição (kit-server) |
| `common\referee.lua` | Kits de árbitros |
| `common\stadiums.lua` | O estádio de cada equipa |
| `common\scoreboards.lua` | O scoreboard de cada competição |
| `common\omb.lua` | A bola de cada competição e o visualizador 3D |
| `common\SleeveBadge.lua` | O badge de manga de cada competição |
| `Stadium_CornerFlag.lua` | As bandeiras de canto do pack |
| `KitCreator_CornerFlag.lua` | As tuas bandeiras de canto (escrito e acrescentado ao `sider.ini` pela app) |

| livecpk (`cpk.root`) | Serve para |
|---|---|
| `.\livecpk\KitCreator` | O que a app escreve, como os adboards (acrescentado pela app) |
| Packs de adboards (por exemplo `.\livecpk\Adboard_FL26`) | Aparecem na aba Adboards; é preciso um para criar adboards novos |
| `.\content\Stadium_CornerFlag` | O pack de bandeiras de canto |

As outras entradas `cpk.root` também são lidas, por isso a app vê os ficheiros do jogo como o teu jogo os vê.

## Compilar

Precisas de Node 22+, Rust (stable, toolchain MSVC) e dos pré-requisitos do Tauri 2 para Windows (WebView2).

```bash
cd app-tauri
npm install
npx tsc --noEmit                      # typecheck
npm run test:rust                     # testes Rust (leem o jogo real, só leitura)
npx tauri build --no-bundle  # exe em src-tauri/target/release/
npm run dist                          # sobe a versão patch e copia um exe portátil para dist-portable/
```

## Como funciona

| Parte | O que usa |
|---|---|
| App e acesso ao jogo | **Tauri 2 + Rust** (CPK / CRILAYLA, FTEX, FMDL, ficheiros do kit-server) |
| Compositor de texturas | **WebGL2** (uma passagem por camada, máscaras, 16 modos de mistura), cerca de 5 ms por alteração |
| Vista 3D | **three.js** com modelos GLB exportados do template Comet |
| Interface | **React + TypeScript + Vite**, zustand |
| Codificação de texturas | **BC7 / DXT** com `intel_tex_2`, em paralelo com `rayon` |

A textura 2D é a fonte e o 3D só a embrulha, por isso o que vês é o que o jogo recebe.

```
app-tauri/src-tauri/   Núcleo Rust: ficheiros do jogo (cpk, tex, fmdl), equipas, kit-server, exportação
app-tauri/src/         compositor/ (2D), three/ (3D), model/ (dados do kit, templates), ui/
app-tauri/scripts/     Script Blender que exporta os modelos 3D
app-tauri/public/      Modelos 3D, template 2D, logo
docs/                  Notas de design e capturas
```

## Créditos

- Modelos 3D exportados do template Blender **CometKITpreviewer**.
- Funciona com o [Sider](https://github.com/juce/sider) e o seu kit-server, de juce.
- Descodificação de texturas com [`texture2ddecoder`](https://crates.io/crates/texture2ddecoder) e codificação com [`intel_tex_2`](https://crates.io/crates/intel_tex_2).
- O PES KitLab é uma ferramenta de fãs independente, sem ligação à Konami nem a nenhum clube. Os nomes e emblemas de clubes nas capturas pertencem aos respetivos donos.

Se te poupar tempo, podes [pagar-me um café no Ko-fi](https://ko-fi.com/bacoinz).

## Licença

[PolyForm Noncommercial 1.0.0](LICENSE.md). Grátis, podes usá-lo, alterá-lo e partilhar os teus kits:
- para ti, a tua comunidade ou os teus saves;
- numa escola ou numa organização sem fins lucrativos.

Vender a app, ou vender acesso a ela, não é permitido. Para qualquer uso comercial, fala com o autor.
