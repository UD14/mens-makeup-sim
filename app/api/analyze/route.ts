import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

export async function POST(req: Request) {
  try {
    const { image } = await req.json();

    if (!image) {
      return NextResponse.json({ error: "Image is required" }, { status: 400 });
    }

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json({ error: "GEMINI_API_KEY is not set" }, { status: 500 });
    }

    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    // Remove data:image/jpeg;base64, prefix
    const base64Data = image.split(",")[1];

    const prompt = `
      あなたはメンズメイクの専門家です。
      提供された男性の顔写真を分析し、以下の情報を日本語のJSON形式で返却してください。
      
      返却するJSONの型:
      {
        "skinTone": string (例: "イエローベース (春)"),
        "concerns": string[] (例: ["目元のクマ", "青髭", "テカリ"]),
        "eyebrowAdvice": string (具体的な眉の整え方アドバイズ),
        "recommendedItems": [
          { "name": string, "type": string, "reason": string }
        ]
      }

      注意点:
      - 清潔感を重視した、自然なメンズメイクを提案すること。
      - 初心者でも分かりやすい具体的なアドバイスを心がけること。
    `;

    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          data: base64Data,
          mimeType: "image/jpeg", 
        },
      },
    ]);

    const response = await result.response;
    const text = response.text();
    
    // Extract JSON from the response text
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    const jsonStr = jsonMatch ? jsonMatch[0] : text;
    const analysis = JSON.parse(jsonStr);

    return NextResponse.json(analysis);
  } catch (error) {
    console.error("Analysis failed:", error);
    return NextResponse.json({ error: "Analysis failed" }, { status: 500 });
  }
}
