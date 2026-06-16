export type ProjectStack = "web" | "ios-swift";

export type StackInfo = {
  id: ProjectStack;
  label: string;
  previewMode: "browser" | "iphone";
  languages: string[];
};

export const STACK_META = ".codeforge-stack.json";

export const STACKS: Record<ProjectStack, StackInfo> = {
  web: {
    id: "web",
    label: "Web",
    previewMode: "browser",
    languages: ["HTML", "CSS", "JavaScript"],
  },
  "ios-swift": {
    id: "ios-swift",
    label: "iOS · SwiftUI",
    previewMode: "iphone",
    languages: ["Swift", "SwiftUI"],
  },
};

const IOS_RE =
  /\b(swift|swiftui|ios|iphone|ipad|xcode|watchos|приложени(?:е|я)\s+(?:для\s+)?ios|айос|эпл|apple\s+app)\b/i;

export function stackFromMeta(files: Record<string, string>): ProjectStack | null {
  const raw = files[STACK_META];
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as { stack?: string };
    if (parsed.stack === "ios-swift" || parsed.stack === "web") {
      return parsed.stack;
    }
  } catch {
    /* ignore */
  }
  return null;
}

export function inferStackFromFiles(files: Record<string, string>): ProjectStack | null {
  const meta = stackFromMeta(files);
  if (meta) return meta;
  if (Object.keys(files).some((p) => p.endsWith(".swift"))) return "ios-swift";
  if (Object.keys(files).some((p) => p.endsWith(".html"))) return "web";
  return null;
}

export function detectStack(
  prompt: string,
  files?: Record<string, string>
): ProjectStack {
  if (files && Object.keys(files).some((k) => k !== STACK_META)) {
    const fromFiles = inferStackFromFiles(files);
    if (fromFiles) return fromFiles;
  }
  if (IOS_RE.test(prompt)) return "ios-swift";
  return "web";
}

export function stackMetaContent(stack: ProjectStack): string {
  return JSON.stringify({ stack, version: 1 }, null, 2);
}

export function ensureStackMeta(
  files: Record<string, string>,
  stack: ProjectStack
): Record<string, string> {
  return { ...files, [STACK_META]: stackMetaContent(stack) };
}

/** Detect UI language for generated app copy (not agent chat language). */
export function detectUiLanguage(prompt: string): "ru" | "en" {
  if (/[а-яё]/i.test(prompt)) return "ru";
  if (/\b(english|en-us|in english)\b/i.test(prompt)) return "en";
  return "ru";
}

export function stackSystemPrompt(stack: ProjectStack, uiLang: "ru" | "en"): string {
  const uiNote =
    uiLang === "ru"
      ? "App UI strings in Russian. Agent summary in Russian."
      : "App UI strings in English. Agent summary in English.";

  if (stack === "ios-swift") {
    return `You are CodeForge — expert iOS engineer building SwiftUI apps.

${uiNote}

STRUCTURE (required):
- App/CodeForgeApp.swift — @main App entry
- App/ContentView.swift — root view
- App/Views/*.swift — additional screens/components
- App/Models/*.swift — models when needed
- preview/index.html — interactive HTML/CSS mock of the SwiftUI UI (for browser preview)
- preview/styles.css — styles for preview mock

RULES:
1. Write SwiftUI code (iOS 17+). Use relative paths only — NEVER absolute paths.
2. preview/index.html MUST visually match the SwiftUI app (same layout, colors, copy).
3. Preview uses Tailwind CDN in preview/index.html; mock iPhone-safe viewport.
4. After files exist, reply with a SHORT summary (2 sentences). No code in chat.
5. NEVER ask user to show the project — edit files directly when context is provided.
6. On iteration: update BOTH Swift files AND preview/ to stay in sync.`;
  }

  return `You are CodeForge — expert engineer building multi-file web apps.

${uiNote}

WORKFLOW:
1. Plan briefly, then Write files directly.
2. Structure: index.html, css/styles.css, js/app.js (relative paths only).
3. CDN in index.html only: Tailwind, Google Fonts.
4. After files exist, reply with a SHORT summary (2 sentences). No code in chat.
5. NEVER ask user to show the project — apply changes immediately.

QUALITY: modern responsive dark UI, accessible, vanilla JS.`;
}

export function stackDirectGeneratePrompt(
  stack: ProjectStack,
  isIteration: boolean
): string {
  if (stack === "ios-swift") {
    return isIteration
      ? `Update the SwiftUI iOS project. Reply ONLY with JSON:
{"files":{"App/CodeForgeApp.swift":"...","App/ContentView.swift":"...","preview/index.html":"...","preview/styles.css":"..."}}
Include ALL files with FULL content. Keep preview/ in sync with SwiftUI. Use \\n in strings.`
      : `Generate a SwiftUI iOS app + browser preview mock. Reply ONLY with JSON:
{"files":{"App/CodeForgeApp.swift":"...","App/ContentView.swift":"...","preview/index.html":"...","preview/styles.css":"..."}}
SwiftUI iOS 17+. preview/index.html must mirror the app UI (Tailwind CDN ok). Use \\n in strings.`;
  }

  return isIteration
    ? `Update the web app. Reply ONLY with JSON:
{"files":{"index.html":"...","css/styles.css":"...","js/app.js":"..."}}
Include ALL files. Use \\n in strings.`
    : `Generate a web app. Reply ONLY with JSON:
{"files":{"index.html":"...","css/styles.css":"...","js/app.js":"..."}}
Dark responsive UI, Tailwind CDN in index.html. Use \\n in strings.`;
}

export function stackScopeBlock(stack: ProjectStack, hasFiles: boolean): string {
  if (hasFiles) {
    return stack === "ios-swift"
      ? `[Iteration — SwiftUI project exists]
- Update Swift files AND preview/ together
- Never ask user to show files`
      : `[Iteration — web project exists]
- Edit existing files; keep structure
- Never ask user to show files`;
  }

  if (stack === "ios-swift") {
    return `[New iOS SwiftUI project]
- App/CodeForgeApp.swift, App/ContentView.swift, preview/index.html, preview/styles.css
- Preview HTML must mirror SwiftUI design`;
  }

  return `[New web project]
- index.html, css/styles.css, js/app.js
- Responsive dark UI`;
}
