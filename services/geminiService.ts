import { GoogleGenAI, Modality } from "@google/genai";

const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    console.error("API_KEY not found in environment variables");
    return null;
  }
  return new GoogleGenAI({ apiKey });
};

// Generates the text commentary based on game stats
export const generateDogCommentary = async (ducksShot: number, totalDucks: number): Promise<string> => {
  const ai = getClient();
  if (!ai) return "Bark! (API Key missing)";

  const missed = totalDucks - ducksShot;
  const prompt = `
    You are the iconic Laughing Dog from the game Duck Hunt. 
    The player just finished a round.
    Stats: Shot ${ducksShot} ducks, Missed ${missed} ducks. Total ${totalDucks}.
    
    If they played well (shot > 80%), congratulate them but keep your ego.
    If they played poorly, roast them mercilessly and laugh at them.
    Keep it short (max 2 sentences).
    Output only the plain text of what you say.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
    });
    return response.text || "Woof woof! (No response)";
  } catch (error) {
    console.error("Gemini text gen error:", error);
    return "Grrr... (Connection error)";
  }
};

// Generates audio from the commentary
export const generateDogSpeech = async (text: string): Promise<ArrayBuffer | null> => {
  const ai = getClient();
  if (!ai) return null;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Fenrir' }, // Fenrir sounds a bit rougher/deeper
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) return null;

    // Decode base64 to ArrayBuffer
    const binaryString = atob(base64Audio);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes.buffer;
  } catch (error) {
    console.error("Gemini TTS error:", error);
    return null;
  }
};

// Singleton Audio Context to prevent "Too many AudioContexts" error
let audioContext: AudioContext | null = null;

// Helper to play the audio buffer
export const playAudioBuffer = async (buffer: ArrayBuffer) => {
    try {
        if (!audioContext) {
            audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
        }
        
        // Resume if suspended (common browser policy)
        if (audioContext.state === 'suspended') {
            await audioContext.resume();
        }

        const audioBuffer = await audioContext.decodeAudioData(buffer);
        const source = audioContext.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(audioContext.destination);
        source.start(0);
    } catch (e) {
        console.error("Error playing audio", e);
    }
}