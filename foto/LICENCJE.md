# Liczenie kart ze zdjęcia: skąd co jest

Wszystko działa w przeglądarce telefonu. Zdjęcia nie są nigdzie wysyłane ani zapisywane.

- `karty-….onnx` (aktualny numer w `wersja.json`): sieć YOLO11n (Ultralytics, **AGPL-3.0**), start z wag [osos3lom/baloot-fan-v2](https://huggingface.co/osos3lom/baloot-fan-v2), douczona na rysowanych taliach i na zdjęciach z „poker-cards-cxcvz” (Roboflow 100, licencja CC). Rogi kart na tych zdjęciach oznaczyły automatycznie modele sroot/lgd-cards-gen3 i gen4 (AGPL-3.0). Plik modelu jest na licencji AGPL-3.0.
- `ort.wasm.min.mjs`, `ort-wasm-simd-threaded.*`: [ONNX Runtime Web](https://github.com/microsoft/onnxruntime) 1.31.1, MIT.
- `licznik.js`: łączenie znalezionych rogów w karty, część tej aplikacji.
