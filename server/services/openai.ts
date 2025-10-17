import OpenAI from "openai";

// Reference to the javascript_openai blueprint
// the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user

function getOpenAIClient(): OpenAI {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY environment variable is not set");
  }
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
}

export interface FigmaComponent {
  page: string;
  id: string;
  variant: string | null;
}

export interface TaskPlan {
  client: string;
  project: string;
  slot: { name: string };
  tasks: Array<{
    title: string;
    component_id: string;
    variant: string | null;
    estimate_h: number;
    assignee: string;
    status: string;
    parent_epic: string;
  }>;
}

// Component estimation heuristics
const COMPONENT_ESTIMATES: Record<string, number> = {
  hero: 6,
  grid_card: 4,
  card: 4,
  faq: 3,
  navbar: 3,
  footer: 3,
  form: 5,
  gallery: 5,
  button: 1,
  input: 1,
  modal: 3,
  dropdown: 2,
  table: 4,
  chart: 5,
  default: 3,
};

function estimateHours(componentId: string): number {
  const lowerComponent = componentId.toLowerCase();
  
  for (const [key, hours] of Object.entries(COMPONENT_ESTIMATES)) {
    if (lowerComponent.includes(key)) {
      return hours;
    }
  }
  
  return COMPONENT_ESTIMATES.default;
}

export async function generateTaskPlan(
  client: string,
  project: string,
  slot: { name: string },
  components: FigmaComponent[]
): Promise<TaskPlan> {
  const componentsText = components.map(c => 
    `- Page: ${c.page}, Component: ${c.id}${c.variant ? `, Variant: ${c.variant}` : ''}`
  ).join('\n');

  const estimationRules = Object.entries(COMPONENT_ESTIMATES)
    .map(([comp, hours]) => `${comp.toUpperCase()}=${hours}h`)
    .join(', ');

  const prompt = `You are a project planning assistant. Based on the following Figma design components, create a structured task plan for ClickUp.

CLIENT: ${client}
PROJECT: ${project}
SLOT: ${slot.name}

FIGMA COMPONENTS:
${componentsText}

ESTIMATION HEURISTICS: ${estimationRules}

RULES:
1. DO NOT invent components - only use the ones listed above
2. Create one task per component
3. Each task must have:
   - title: descriptive name (e.g., "Implement hero-split component")
   - component_id: the exact component id from the list
   - variant: the exact variant from the list (or null if not specified)
   - estimate_h: hours estimate based on component type (use heuristics)
   - assignee: always "dev1"
   - status: always "To Do"
   - parent_epic: the page name from Figma (this will be the epic/parent task name)
4. Group tasks by their parent_epic (page)

Return a JSON object with this exact structure:
{
  "client": "${client}",
  "project": "${project}",
  "slot": { "name": "${slot.name}" },
  "tasks": [
    {
      "title": "task title",
      "component_id": "component-id",
      "variant": "variant-name or null",
      "estimate_h": number,
      "assignee": "dev1",
      "status": "To Do",
      "parent_epic": "page name"
    }
  ]
}`;

  try {
    const openai = getOpenAIClient();
    const response = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [
        {
          role: "system",
          content: "You are a project planning expert. Generate structured task plans in JSON format. Always follow the exact schema provided."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      response_format: { type: "json_object" },
      max_completion_tokens: 8192
    });

    const content = response.choices[0].message.content;
    if (!content) {
      throw new Error("OpenAI returned empty response");
    }

    const taskPlan = JSON.parse(content) as TaskPlan;
    
    // Apply heuristic estimates if OpenAI didn't provide good ones
    taskPlan.tasks = taskPlan.tasks.map(task => ({
      ...task,
      estimate_h: task.estimate_h || estimateHours(task.component_id)
    }));

    return taskPlan;
  } catch (error: any) {
    throw new Error(`OpenAI task planning failed: ${error.message}`);
  }
}
