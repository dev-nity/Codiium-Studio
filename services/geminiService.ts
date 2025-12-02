import { GoogleGenAI, Modality, GenerateContentResponse, Type } from "@google/genai";

// Initialize the client
// NOTE: In a real production app, you might proxy this through a backend to hide the key,
// or use Firebase App Check. For this demo, we use the env variable directly.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// 1. Chatbot Logic
export const generateChatResponse = async (history: {role: string, parts: {text: string}[]}[], message: string): Promise<string> => {
  try {
    const chat = ai.chats.create({
      model: 'gemini-3-pro-preview',
      history: history,
      config: {
        systemInstruction: "You are an expert web development assistant for Codiium Builder. Help users with design, CSS, and content generation.",
      }
    });

    const response: GenerateContentResponse = await chat.sendMessage({ message });
    return response.text || "I couldn't generate a response.";
  } catch (error) {
    console.error("Chat Error:", error);
    return "Sorry, I encountered an error processing your request.";
  }
};

// 2. Image Analysis Logic
export const analyzeImage = async (base64Image: string, prompt: string): Promise<string> => {
  try {
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg', // Assuming jpeg for simplicity, can detect from header
              data: base64Image
            }
          },
          {
            text: prompt || "Analyze this image and describe how to build a website layout based on it."
          }
        ]
      }
    });
    return response.text || "No analysis available.";
  } catch (error) {
    console.error("Image Analysis Error:", error);
    return "Failed to analyze image.";
  }
};

// 3. Text-to-Speech Logic
export const generateSpeech = async (text: string): Promise<ArrayBuffer | null> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-preview-tts',
      contents: {
        parts: [{ text: text }]
      },
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' } // 'Kore', 'Puck', 'Fenrir', 'Charon'
          }
        }
      }
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (base64Audio) {
      // Decode base64 to ArrayBuffer
      const binaryString = atob(base64Audio);
      const len = binaryString.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      return bytes.buffer;
    }
    return null;
  } catch (error) {
    console.error("TTS Error:", error);
    return null;
  }
};

// 4. Layout Generation Logic
export const generateComponentLayout = async (prompt: string): Promise<any | null> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: `Generate a JSON structure for a website section based on this request: "${prompt}".
      
      The JSON must adhere to this interface:
      interface BuilderElement {
        id: string; // use random strings
        type: 'section' | 'container' | 'heading' | 'text' | 'image' | 'button' | 'row' | 'column';
        children: BuilderElement[];
        props: {
          text?: string;
          src?: string;
          style?: any; // React CSS properties
        };
      }

      Return ONLY valid JSON. The root should be a 'section' or 'container'.`,
      config: {
        responseMimeType: 'application/json',
      }
    });

    const text = response.text;
    if (text) {
      return JSON.parse(text);
    }
    return null;
  } catch (error) {
    console.error("Layout Gen Error:", error);
    return null;
  }
};

// 5. Text Refinement
export const refineText = async (currentText: string): Promise<string | null> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Rewrite the following text to be more professional, engaging, and concise for a website. Return ONLY the rewritten text, no quotes or explanations.\n\nText: "${currentText}"`,
    });
    return response.text?.trim() || null;
  } catch (error) {
    console.error("Refine Text Error:", error);
    return null;
  }
};

// 6. Design System Generation
export const generateDesignSystem = async (prompt: string): Promise<{ background: string, font: string, colors: string[] } | null> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Generate a simple web design system based on this vibe: "${prompt}".
      
      Return a JSON object with exactly these keys:
      - background: a hex color string for the background
      - font: a string name of a web safe font or common Google Font (e.g. Inter, Roboto, Playfair Display)
      - colors: an array of 5 hex color strings representing a color palette
      
      Return ONLY valid JSON.`,
      config: {
        responseMimeType: 'application/json',
      }
    });

    const text = response.text;
    if (text) {
      return JSON.parse(text);
    }
    return null;
  } catch (error) {
    console.error("Design System Gen Error:", error);
    return null;
  }
};
