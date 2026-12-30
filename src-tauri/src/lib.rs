#[derive(serde::Serialize)]
struct RecognizedLine {
    text: String,
    top: f32,
    bottom: f32,
}

#[cfg(target_os = "windows")]
async fn recognize_image(image: Vec<u8>) -> Result<Vec<RecognizedLine>, String> {
    use windows::Graphics::Imaging::BitmapDecoder;
    use windows::Media::Ocr::OcrEngine;
    use windows::Storage::Streams::{DataWriter, InMemoryRandomAccessStream};

    async fn run(image: Vec<u8>) -> windows::core::Result<Vec<RecognizedLine>> {
        let stream = InMemoryRandomAccessStream::new()?;
        let writer = DataWriter::CreateDataWriter(&stream)?;
        writer.WriteBytes(&image)?;
        writer.StoreAsync()?.await?;
        writer.DetachStream()?;
        stream.Seek(0)?;
        let decoder = BitmapDecoder::CreateAsync(&stream)?.await?;
        let bitmap = decoder.GetSoftwareBitmapAsync()?.await?;
        let engine = OcrEngine::TryCreateFromUserProfileLanguages()?;
        let result = engine.RecognizeAsync(&bitmap)?.await?;
        let mut lines = Vec::new();
        for line in result.Lines()? {
            let mut top = f32::INFINITY;
            let mut bottom = 0.0_f32;
            for word in line.Words()? {
                let rect = word.BoundingRect()?;
                top = top.min(rect.Y);
                bottom = bottom.max(rect.Y + rect.Height);
            }
            if top.is_finite() {
                lines.push(RecognizedLine { text: line.Text()?.to_string(), top, bottom });
            }
        }
        Ok(lines)
    }

    run(image).await.map_err(|error| format!("OCR de Windows no disponible: {error}. Comprueba que tienes instalado el reconocimiento de texto en español en Windows."))
}

#[tauri::command]
async fn recognize_exam_page(image: Vec<u8>) -> Result<Vec<RecognizedLine>, String> {
    #[cfg(target_os = "windows")]
    {
        recognize_image(image).await
    }
    #[cfg(not(target_os = "windows"))]
    {
        let _ = image;
        Err("El reconocimiento de PDF escaneados solo está disponible en Windows.".into())
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .invoke_handler(tauri::generate_handler![recognize_exam_page])
        .run(tauri::generate_context!())
        .expect("error while running ApruebaLaPAU");
}
