
import { GoogleGenAI, Type, Modality } from "@google/genai";
import { TriageResult, UrgencyLevel } from "../types";

const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Uses gemini-flash-lite-latest for high-speed low-latency triage.
 * Now includes pregnancy detection and specific prioritization logic.
 */
export const performTriage = async (symptoms: string, age: number, gender: string = 'Other', preferredLanguage: string = 'English'): Promise<TriageResult> => {
  try {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: "gemini-flash-lite-latest",
      contents: `Patient: ${age} years old, Gender: ${gender}. Symptoms: "${symptoms}". Preferred Language: ${preferredLanguage}. Provide triage categorization.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            urgency: { type: Type.STRING, enum: ['CRITICAL', 'URGENT', 'HIGH', 'MODERATE', 'ROUTINE'] },
            score: { type: Type.NUMBER },
            reasoning: { type: Type.STRING },
            flags: { type: Type.ARRAY, items: { type: Type.STRING } }
          },
          required: ["urgency", "score", "reasoning", "flags"]
        },
        systemInstruction: "You are a professional medical triage system. Categorize patient urgency precisely. SPECIAL PROTOCOL: If symptoms (nausea, missed cycle, abdominal pain, etc.) and age/gender suggest potential pregnancy, ALWAYS append 'POTENTIAL_PREGNANCY' to flags and ensure a minimum priority of 'HIGH'. If there are red flags like severe bleeding or cramping with potential pregnancy, use 'CRITICAL' or 'URGENT'."
      },
    });

    const result = JSON.parse(response.text || '{}');
    return {
      urgency: (result.urgency as UrgencyLevel) || UrgencyLevel.MODERATE,
      score: result.score || 50,
      reasoning: result.reasoning || "Standard clinical evaluation.",
      flags: result.flags || []
    };
  } catch (error) {
    console.error("Triage Error:", error);
    return { urgency: UrgencyLevel.MODERATE, score: 50, reasoning: "Evaluation based on safety fallback.", flags: ["System Fallback"] };
  }
};

/**
 * Uses gemini-3-flash-preview for medical-grade transcription.
 */
export const transcribeAudio = async (base64Audio: string): Promise<string> => {
  try {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: {
        parts: [
          { inlineData: { mimeType: "audio/wav", data: base64Audio } },
          { text: "Accurately transcribe the medical symptoms described in this audio." }
        ]
      }
    });
    return response.text || "";
  } catch (error) {
    console.error("Transcription Error:", error);
    return "Failed to transcribe audio.";
  }
};

/**
 * Uses gemini-2.5-flash-preview-tts for high-quality audio announcements.
 */
export const generateSpeech = async (text: string): Promise<string> => {
  try {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } }
      }
    });
    return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data || "";
  } catch (error) {
    console.error("TTS Error:", error);
    return "";
  }
};

/**
 * Uses gemini-3-pro-preview with thinking mode (budget 32768) and search grounding.
 */
export const clinicalAssistantChat = async (message: string, history: any[] = []): Promise<any> => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: "gemini-3-pro-preview",
    contents: [...history, { role: 'user', parts: [{ text: message }] }],
    config: {
      thinkingConfig: { thinkingBudget: 32768 },
      tools: [{ googleSearch: {} }],
      systemInstruction: "You are Aria, an advanced clinical assistant. You provide high-reasoning answers using search grounding for accuracy."
    }
  });
  return {
    text: response.text,
    sources: response.candidates?.[0]?.groundingMetadata?.groundingChunks || []
  };
};

/**
 * Uses gemini-2.5-flash with googleMaps grounding for clinic discovery.
 */
export const findNearbyClinics = async (lat: number, lng: number): Promise<any> => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: "List the nearest 3 high-rated medical clinics to my current coordinates for immediate consultation.",
    config: {
      tools: [{ googleMaps: {} }],
      toolConfig: { retrievalConfig: { latLng: { latitude: lat, longitude: lng } } }
    }
  });
  return {
    text: response.text,
    sources: response.candidates?.[0]?.groundingMetadata?.groundingChunks || []
  };
};
