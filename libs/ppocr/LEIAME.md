# Modelos do leitor neural (leitura/neural.js)

- `det.onnx`: PP-OCRv5_mobile_det (acha as linhas de texto), de https://huggingface.co/PaddlePaddle/PP-OCRv5_mobile_det_onnx
- `rec.onnx`: latin_PP-OCRv5_mobile_rec (lê cada linha, alfabeto latino), de https://huggingface.co/PaddlePaddle/latin_PP-OCRv5_mobile_rec_onnx
- `dict.txt`: os 836 caracteres do `rec.onnx` (`character_dict` do `inference.yml` do mesmo repositório), um por linha; o índice 0 do modelo é o "vazio" e o último é o espaço.

Licença: Apache-2.0 (PaddlePaddle/PaddleOCR). Baixados em 24/12/2026, sem alteração.

`../onnx/`: onnxruntime-web 1.31.1 (npm), arquivos `ort.wasm.min.js`, `ort-wasm-simd-threaded.mjs` e `ort-wasm-simd-threaded.wasm`, licença MIT (`../onnx/LICENSE`).
