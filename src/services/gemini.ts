import { GoogleGenAI } from "@google/genai";

const API_KEY = process.env.GEMINI_API_KEY;

export async function transcribeAudio(audioBase64: string, mimeType: string, format: 'text' | 'srt' = 'text') {
  if (!API_KEY) {
    throw new Error("Gemini API key is missing. Please configure it in the Secrets panel.");
  }

  const ai = new GoogleGenAI({ apiKey: API_KEY });
  
  // Using gemini-flash-latest for reliable multimodal performance
  const model = "gemini-flash-latest";

  const prompt = format === 'srt' 
    ? `
    這是一個會議的音檔，請逐字整理每個人的內容，並輸出為標準的 SRT 字幕格式。
    規則：
    1. 除了語氣詞與贅詞之外，請不要刪減內容。
    2. 請根據實際音檔內容呈現。
    3. SRT 格式必須包含：序號、時間軸 (00:00:00,000 --> 00:00:00,000)、說話者標籤與內容。
    4. 內容格式：[說話者] 內容
    5. 確保時間軸精確對應音檔。
    `
    : `
    這是一個會議的音檔，請逐字整理每個人的內容。
    規則：
    1. 除了語氣詞（如：嗯、啊、喔）與贅詞（如：那個、然後、就是）之外，請不要刪減內容。
    2. 請根據實際音檔內容呈現，不要進行摘要。
    3. 請辨識不同的說話者，並以「說話者 A」、「說話者 B」等標籤區分（如果能聽出名字請直接使用名字）。
    4. 格式請使用：
       [時間戳記] 說話者：內容
    5. 如果有聽不清楚的地方，請標註 [聽不清]。
    `;

  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: [
        {
          parts: [
            { text: prompt },
            {
              inlineData: {
                mimeType: mimeType,
                data: audioBase64,
              },
            },
          ],
        },
      ],
    });

    return response.text;
  } catch (error) {
    console.error("Transcription error:", error);
    throw error;
  }
}
