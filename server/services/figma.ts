import fetch from "node-fetch";
import type { FigmaComponent } from "./openai";

interface FigmaMinJson {
  pages: Array<{
    name: string;
    frames?: Array<{
      name: string;
      components: Array<{
        id: string;
        variant?: string | null;
      }>;
    }>;
    components?: Array<{
      id: string;
      variant?: string | null;
    }>;
  }>;
}

export async function extractComponentsFromJson(
  jsonData: FigmaMinJson
): Promise<FigmaComponent[]> {
  const components: FigmaComponent[] = [];

  for (const page of jsonData.pages) {
    // Handle frames with components
    if (page.frames) {
      for (const frame of page.frames) {
        for (const comp of frame.components) {
          components.push({
            page: page.name,
            id: comp.id,
            variant: comp.variant || null,
          });
        }
      }
    }

    // Handle direct page components
    if (page.components) {
      for (const comp of page.components) {
        components.push({
          page: page.name,
          id: comp.id,
          variant: comp.variant || null,
        });
      }
    }
  }

  return components;
}

export async function extractComponentsFromFigmaAPI(
  fileKey: string
): Promise<FigmaComponent[]> {
  const figmaToken = process.env.FIGMA_TOKEN;
  
  if (!figmaToken) {
    throw new Error("FIGMA_TOKEN not configured");
  }

  const response = await fetch(`https://api.figma.com/v1/files/${fileKey}`, {
    headers: {
      "X-Figma-Token": figmaToken,
    },
  });

  if (!response.ok) {
    throw new Error(`Figma API error: ${response.statusText}`);
  }

  const data: any = await response.json();
  const components: FigmaComponent[] = [];

  // Component name heuristics - detect common component types
  const componentPatterns = [
    "hero",
    "card",
    "navbar",
    "footer",
    "faq",
    "form",
    "gallery",
    "button",
    "input",
    "modal",
    "dropdown",
    "table",
    "chart",
  ];

  function extractFromNode(node: any, pageName: string) {
    if (!node) return;

    const nodeName = (node.name || "").toLowerCase();
    
    // Check if node name matches component patterns
    for (const pattern of componentPatterns) {
      if (nodeName.includes(pattern)) {
        components.push({
          page: pageName,
          id: node.name,
          variant: null, // Figma API doesn't expose variant info easily
        });
        break;
      }
    }

    // Recursively check children
    if (node.children) {
      for (const child of node.children) {
        extractFromNode(child, pageName);
      }
    }
  }

  // Extract from document pages
  if (data.document && data.document.children) {
    for (const page of data.document.children) {
      const pageName = page.name || "Unnamed Page";
      
      if (page.children) {
        for (const node of page.children) {
          extractFromNode(node, pageName);
        }
      }
    }
  }

  return components;
}
