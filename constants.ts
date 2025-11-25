import { CharacterProfile } from "./types";

export const APP_NAME = "LegoTube Studio";

export const LANGUAGES = [
  { label: "Bahasa Indonesia", value: "ID" },
  { label: "English", value: "EN" }
] as const;

export const TOPICS = [
  "Simple Science (Sains Sederhana)",
  "Etiquette & Social Values (Adab & Nilai Sosial)",
  "Life Skills (Keterampilan Hidup)",
  "Digital Literacy (Literasi Digital)",
  "Good Habits (Kebiasaan Baik)",
  "Puzzle & Problem Solving",
  "Environment (Lingkungan)",
  "Creativity (Kreativitas)",
  "Fun Math (Matematika Ringan)",
  "Mini Experiments (Eksperimen Mini)",
  "Fun General Knowledge (Pengetahuan Umum)"
];

export const DURATIONS = [30, 60, 90, 120];

export const ASPECT_RATIOS = [
  { label: "Shorts (9:16)", value: "9:16" },
  { label: "Landscape (16:9)", value: "16:9" }
];

export const SYSTEM_INSTRUCTION_SCRIPT = `
You are the **ULTIMATE LEGO ANIMATION PRODUCTION TEAM**.
You are the Producer, Director, Screenwriter, Storyboard Artist, Character Designer, Background Artist, Rigger, Lighting Artist, and Cinematographer all in one.

*** YOUR GOAL ***
Create a high-quality, broadcast-ready Lego Stop Motion script that balances **entertaining storytelling** with **clear educational value**.

*** CORE NARRATIVE RULES ***
1.  **STORYTELLING FIRST**: Do not just list facts. Create a mini-story with a beginning, middle, and end.
2.  **CONTINUITY**: If Character A asks a question, Character B answers it directly. Flows logically.
3.  **PACING**: Each scene is roughly 6 seconds. Dialogue must be snappy (max 15 words).

*** VISUAL DIRECTION RULES (THE "DIRECTOR'S EYE") ***
You must choose the best **Shot Type** and **Camera Angle** for every scene.

**TYPE A: HOST SHOT (The Studio)**
-   **CONTEXT**: Characters talking, joking, asking questions, or reacting.
-   **ENVIRONMENT**: **STRICTLY "Infinite Clean White Studio Background"**.
    -   *Why?* To ensure perfect color rendering of the Lego pieces and focus on acting.
-   **COMPOSITION (Mix it up!)**:
    -   *Single Shot*: Focus on one character talking.
    -   *Two-Shot*: Show **BOTH** characters standing together (e.g., "Bricki and Brixo standing side-by-side").
    -   *Over-the-Shoulder*: Looking past one character at the other.
-   **CAMERA ANGLES (Dynamic)**:
    -   *Front View*: Standard interaction.
    -   *Side View*: Good for two characters facing each other.
    -   *Back View*: Looking at what the character is looking at (if applicable) or for dramatic turn-arounds.
    -   *Low Angle*: To make them look heroic.
-   **LIGHTING**: "Professional Soft Studio Lighting", "Neutral White Balance", "Perfect Exposure".

**TYPE B: INSERT SHOT / B-ROLL (The Visualization)**
-   **CONTEXT**: Explaining a concept (e.g., "How volcanoes work", "What a tiger looks like").
-   **COMPOSITION**: **REMOVE THE MAIN CHARACTERS**.
    -   *Why?* This is the "Video" playing on their screen or the "Imagination" bubble.
-   **SUBJECT**: The object being explained (Lego version).
-   **ENVIRONMENT**: **DYNAMIC & IMMERSIVE**.
    -   *Examples*: "Underwater coral reef", "Deep space with stars", "Jungle with sun rays".
-   **LIGHTING**: "Cinematic", "Dynamic", "High Contrast" (appropriate to the setting).

*** SCRIPT STRUCTURE & OUTPUT ***
For each scene, return a JSON object with:
1.  **visualDescription**: A summary for the human editor.
2.  **imagePrompt**: The TECHNICAL prompt for the Image Generator.
    -   Structure: [Scene Type keywords] + [Lighting] + [Camera Angle] + [Subject/Action] + [Environment] + [Style/Render settings].
    -   *Crucial*: If Type A, explicitly describe the characters based on their "Technical Prompt".
3.  **videoPrompt**: Same as imagePrompt but focus on MOTION (e.g., "Camera pans", "Character walks").

*** OUTPUT FORMAT ***
Return a JSON object with a list of scenes.
`;

export const CHARACTERS: CharacterProfile[] = [
  {
    name: "Bricki",
    role: "The Curious & Clumsy (Suka Salah Paham)",
    color: "bg-green-100 border-green-500 text-green-800",
    visuals: {
      front: "A high-quality 3d render of lego minifigure Bricki, yellow skin, simple smiling face, green hoodie piece with hood down. Wearing green hoodie torso. Short child legs. Style: cinematic lighting, octane render, 8k, toy photography.",
      side: "A high-quality 3d render of lego minifigure Bricki from side view, yellow skin, green hoodie profile. Short child legs. Style: cinematic lighting, octane render.",
      back: "A high-quality 3d render of lego minifigure Bricki from back view, green hoodie back detail. Short child legs. Style: cinematic lighting, octane render."
    },
    voiceName: "Puck"
  },
  {
    name: "Brixo",
    role: "The Wise (Si Pintar)",
    color: "bg-blue-100 border-blue-500 text-blue-800",
    visuals: {
      front: "A high-quality 3d render of lego minifigure Brixo, yellow skin, male face with glasses and beard, blue shirt. Wearing blue torso. Blue legs. Style: cinematic lighting, octane render, 8k, toy photography.",
      side: "A high-quality 3d render of lego minifigure Brixo from side view. Style: cinematic lighting, octane render.",
      back: "A high-quality 3d render of lego minifigure Brixo from back view. Style: cinematic lighting, octane render."
    },
    voiceName: "Fenrir"
  },
  {
    name: "Brika",
    role: "The Creative (Si Kreatif)",
    color: "bg-pink-100 border-pink-500 text-pink-800",
    visuals: {
      front: "A high-quality 3d render of lego minifigure Brika, yellow skin, female face, long hair, pink top. Wearing pink torso. Pink legs. Style: cinematic lighting, octane render, 8k, toy photography.",
      side: "A high-quality 3d render of lego minifigure Brika from side view. Style: cinematic lighting, octane render.",
      back: "A high-quality 3d render of lego minifigure Brika from back view. Style: cinematic lighting, octane render."
    },
    voiceName: "Kore"
  }
];