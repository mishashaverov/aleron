# Design-to-Code Harness v1.0

Переиспользуемый CLI для доказательной проверки Figma-to-code workflow. Harness не заменяет установленные Skills, а соединяет их артефактами и запускает исполняемые проверки.

## Что делает

- Design Orchestrator — запускает последовательность `context → parser → assets → implementation gate → QA → correction loop → report`.
- Asset Manager — принимает manifest из Figma MCP или Figma REST-адаптера, скачивает ассеты, дедуплицирует по `imageHash`/ID и сохраняет `raw/` и `optimized/`. PNG оптимизируется через `pngjs`, SVG — через `svgo`.
- Design Parser — превращает Figma MCP XML или JSON в нормализованный `design.spec.json`.
- Pixel Diff — сравнивает PNG попиксельно и пишет diff PNG/JSON.
- Geometry Diff — сравнивает `bounds` узлов дизайна с DOM-узлами, отмеченными `data-design-id`.
- Visual QA Runner — сравнивает предоставленные PNG-скриншоты и, при наличии, DOM snapshot. Браузерные проверки выполняются отдельно.
- Correction Loop — повторяет QA после явно заданной команды исправления, с лимитом итераций.

## Установка

```bash
cd harness
npm install
npm run lint
npm test
npm run doctor
```

## Команды

```bash
node bin/design-harness.js parse-design --input metadata.xml --output design.spec.json
node bin/design-harness.js assets --manifest figma-assets.json --out assets/design
FIGMA_TOKEN=... node bin/design-harness.js figma-assets --file-key <file-key> --node-id <desktop-node-id>,<mobile-node-id> --out assets/design
node bin/design-harness.js pixel-diff --reference reference/desktop.png --actual artifacts/qa/desktop.png --diff artifacts/qa/desktop.diff.png --report artifacts/qa/desktop.pixel.json
node bin/design-harness.js geometry-diff --design design.spec.json --dom artifacts/qa/desktop.dom.json --output artifacts/qa/desktop.geometry.json --tolerance 2
node bin/design-harness.js qa --config qa.json
node bin/design-harness.js correct --config qa.json --command 'npm run fix:visual' --max-iterations 2
node bin/design-harness.js orchestrate --config config/acceptance.json --dry-run
```

## Figma asset manifest

Asset Manager принимает как нормализованный формат:

```json
{
  "assets": [
    { "id": "hash", "kind": "raster", "imageHash": "hash", "format": "png", "url": "https://...", "nodeId": "1:2", "nodeName": "Hero" },
    { "id": "vector-url", "kind": "vector", "format": "svg", "url": "https://...", "nodeId": "1:3" }
  ]
}
```

так и в формате выгрузки Figma MCP с `sections[].rawImages` и `sections[].svgAssets`. Временные URL нужно передавать сразу после получения: они короткоживущие.

Для полностью автоматического извлечения без MCP-manifest доступна команда `figma-assets`. Она использует Figma REST API, `FIGMA_TOKEN`, `fileKey` и список корневых node IDs; исходные image fills берутся из `/files/:key/images`, а векторы экспортируются в SVG через `/images/:key`.

Asset Manager сохраняет исходник отдельно от оптимизированной копии; он не переписывает design source. PNG/SVG оптимизируются, JPEG/WebP/GIF в v1.0 копируются без перекодирования.

## Design spec и DOM contract

Design Parser нормализует узлы к:

```json
{ "id": "1:2", "name": "Hero", "type": "FRAME", "bounds": { "x": 0, "y": 0, "width": 1440, "height": 600 } }
```

DOM Runner собирает только элементы с `data-design-id` или `data-node-id`:

```html
<section data-design-id="1:2" data-design-name="Hero"></section>
```

Координаты DOM измеряются в viewport coordinates. `Geometry Diff` использует независимые допуски для `x`, `y`, `width`, `height`.

## QA config

Используй [config/acceptance.json](./config/acceptance.json) как шаблон. Reference screenshot должен называться `<viewport.name>.png`. Runner читает скриншоты из `referenceDir` и `actualDir` и сохраняет `qa-report.json`, `qa-report.md` и diff-файлы в `outputDir`. Браузер и снятие скриншотов в харнесс не входят.

`correctionCommand` не встроен в Harness: он принадлежит проекту и запускается только при явной конфигурации. В команду передаются `DESIGN_QA_REPORT`, `DESIGN_QA_ITERATION` и `DESIGN_QA_FIX_MODE=1`.

## Границы ответственности Skills

- `designer-to-code-translator` создаёт implementation brief и acceptance criteria.
- `figma-design-to-code` получает high-fidelity Figma context/screenshot и определяет правила реализации.
- `image-to-code` отвечает за реализацию по screenshot/mockup и local prototype workflow.
- `design-qa` выносит продуктовый QA verdict `Ready`, `Ready after fixes` или `Not ready`.

Harness не копирует эти решения: он проверяет входные артефакты и поставляет измеримые evidence.

## Ограничения v1.0

- Прямой вызов Figma MCP из Node CLI не выполняется: CLI принимает manifest, который выдаёт MCP, либо может быть обёрнут проектным REST-адаптером.
- Asset Manager сохраняет исходник отдельно от оптимизированной копии; он не переписывает design source.
- Pixel Diff работает с PNG; JPEG/WebP нужно предварительно привести к PNG.
- Geometry Diff требует явной связи Figma node ↔ DOM через `data-design-id`/`data-node-id`.
- Correction Loop не угадывает CSS-исправления и не мутирует код без заданной команды.
- Скриншоты и DOM snapshot создаются отдельно. Проверка не выполняет интерактивный или мобильный QA и не сообщает о состоянии консоли браузера.
