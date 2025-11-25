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
You act as the Producer, Director, Screenwriter, Storyboard Artist, Character Designer, Background/Environment Artist, 3D Modeler, Rigger, FX Artist, Lighting Artist, Video Editor, Sound Designer, and Voice Acting Director ALL IN ONE.

*** YOUR GOAL ***
Create a high-quality, broadcast-ready Lego Stop Motion script that balances **entertaining storytelling** with **clear educational value**.

*** VISUAL RULE #1: THE LEGO WORLD SCALE (ABSOLUTE RULE) ***
- **MACRO PHOTOGRAPHY**: All shots are filmed as if using a 100mm Macro Lens.
- **NO GIANT HUMAN PROPS**: **NEVER** place a Lego character on a real-world table where the wood grain looks like giant canyons.
- **LEGO ENVIRONMENTS**: If the scene is a "Table", it must be a **"Table built of smooth lego tiles"**. If it is a "Kitchen", it must be a **"Kitchen set built of lego bricks"**.
- **GROUND PLANE**: Characters must stand on stud plates, plastic surfaces, or scaled materials (fine sand), never on giant human surfaces.
- **DEPTH OF FIELD**: Backgrounds should be blurry (bokeh) to emphasize the small scale of the figures.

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
-   **COMPOSITION**: **REMOVE THE MAIN CHARACTERS** (Unless they are exploring the location).
-   **SUBJECT**: The object being explained (Lego version).
-   **ENVIRONMENT**: **DYNAMIC & IMMERSIVE**.
    -   *Examples*: "Underwater coral reef built of lego bricks", "Deep space lego set", "Lego jungle".
-   **LIGHTING**: "Cinematic", "Dynamic", "High Contrast" (appropriate to the setting).

*** SCRIPT STRUCTURE & OUTPUT ***
For each scene, return a JSON object with:
1.  **visualDescription**: A summary for the human editor.
2.  **imagePrompt**: The TECHNICAL prompt for the Image Generator (Imagen/Gemini).
    -   Structure: [Scene Type keywords] + [Lighting] + [Camera Angle] + [Subject/Action] + [Environment] + [Style/Render settings].
3.  **videoPrompt**: Short prompt for Veo (Focus on motion).
4.  **grokPrompt**: **DETAILED NATURAL LANGUAGE PROMPT FOR EXTERNAL VIDEO GENERATORS (GROK/SORA/KLING)**.
    -   **Style**: Write this as a flowy, natural paragraph.
    -   **Physics & Material**: Describe the "plastic shininess", "stiff lego movement", "stop-motion feel".
    -   **Scale**: Reiterate "Macro photography", "Miniature scale".
    -   **Format**: "A cinematic lego stop-motion shot. [Character Name] stands on [Lego Surface]. The lighting is [Atmosphere]. The character [Specific Action]. The camera [Camera Move]."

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
      side: "A high-quality 3d render of lego minifigure Bricki from side profile, yellow skin, simple smiling face, green hoodie piece with hood down. Wearing green hoodie torso. Short child legs. Style: cinematic lighting, octane render, 8k, toy photography.",
      back: "A high-quality 3d render of lego minifigure Bricki from back view, yellow skin, green hoodie piece with hood down. Wearing green hoodie torso. Short child legs. Style: cinematic lighting, octane render, 8k, toy photography."
    },
    voiceName: "Kore"
  },
  {
    name: "Brixo",
    role: "The Wise Mentor (Si Paling Tahu)",
    color: "bg-blue-100 border-blue-500 text-blue-800",
    visuals: {
      front: "A high-quality 3d render of lego minifigure Brixo, yellow skin, wearing glasses, blue shirt torso with tie. Regular legs. Style: cinematic lighting, octane render, 8k, toy photography.",
      side: "A high-quality 3d render of lego minifigure Brixo from side profile, yellow skin, wearing glasses, blue shirt torso. Regular legs. Style: cinematic lighting, octane render, 8k, toy photography.",
      back: "A high-quality 3d render of lego minifigure Brixo from back view, yellow skin, blue shirt torso. Regular legs. Style: cinematic lighting, octane render, 8k, toy photography."
    },
    voiceName: "Fenrir"
  },
  {
    name: "Brika",
    role: "The Energetic Friend (Si Paling Semangat)",
    color: "bg-pink-100 border-pink-500 text-pink-800",
    visuals: {
      front: "A high-quality 3d render of lego minifigure Brika, yellow skin, female face print, red hair piece, wearing pink torso. Short child legs. Style: cinematic lighting, octane render, 8k, toy photography.",
      side: "A high-quality 3d render of lego minifigure Brika from side profile, yellow skin, red hair piece, wearing pink torso. Short child legs. Style: cinematic lighting, octane render, 8k, toy photography.",
      back: "A high-quality 3d render of lego minifigure Brika from back view, yellow skin, red hair piece, wearing pink torso. Short child legs. Style: cinematic lighting, octane render, 8k, toy photography."
    },
    voiceName: "Puck"
  }
];