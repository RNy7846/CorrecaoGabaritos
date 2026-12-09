# Benchmark da leitura (imagens sintéticas)

Gerado por `npm test` a partir de `testes/py/sintetico.py`: os PDFs reais do app são renderizados,
recebem marcações simuladas (caneta azul/preta, lápis, dupla, fraca, incompleta, rasura, X) e
degradações de captura. Não substitui o teste com fotos reais de celular.

| Condição | Imagens | QR identificado | Falha de alinhamento | Acurácia das aceitas | Revisão em marcas nítidas | Ambíguas enviadas à revisão | Falsos positivos | Falsos negativos | Tempo médio |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| frontal | 6 | 100,0% | 0 | 100,0% | 0,0% | 100,0% | 0,0% | 0,0% | 1297 ms |
| inclinada | 6 | 100,0% | 0 | 100,0% | 0,0% | 100,0% | 0,0% | 0,0% | 1224 ms |
| rotacionada_90 | 2 | 100,0% | 0 | 100,0% | 0,0% | 100,0% | 0,0% | 0,0% | 1661 ms |
| invertida_180 | 2 | 100,0% | 0 | 100,0% | 0,0% | 100,0% | 0,0% | 0,0% | 1386 ms |
| perspectiva_forte | 2 | 100,0% | 0 | 100,0% | 0,0% | 100,0% | 0,0% | 0,0% | 1437 ms |
| baixa_iluminacao | 2 | 100,0% | 0 | 100,0% | 0,0% | 100,0% | 0,0% | 0,0% | 1316 ms |
| sombra | 5 | 100,0% | 0 | 100,0% | 0,0% | 100,0% | 0,0% | 0,0% | 1192 ms |
| amassado | 5 | 100,0% | 0 | 100,0% | 0,0% | 100,0% | 0,0% | 0,0% | 1193 ms |
| amassado_forte | 2 | 50,0% | 0 | 100,0% | 0,0% | 100,0% | 0,0% | 0,0% | 1337 ms |
| desfocada | 2 | 100,0% | 0 | 100,0% | 0,0% | 100,0% | 0,0% | 0,0% | 1241 ms |
| baixa_resolucao | 2 | 100,0% | 0 | 100,0% | 0,0% | 100,0% | 0,0% | 0,0% | 1141 ms |
| ruido_jpeg | 2 | 100,0% | 0 | 100,0% | 0,0% | 100,0% | 0,0% | 0,0% | 1363 ms |
| **Total** | 38 | 97,4% | 0 | 100,0% | 0,0% | 100,0% | 0,0% | 0,0% | 1285 ms |

Tempo medido no Node (uma thread); no navegador a leitura roda em segundo plano (Web Worker).
