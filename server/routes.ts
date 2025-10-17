import type { Express } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import { generateTaskPlan } from "./services/openai";
import { ClickUpService } from "./services/clickup";
import {
  extractComponentsFromJson,
  extractComponentsFromFigmaAPI,
} from "./services/figma";

// Configure multer for file uploads
const upload = multer({ storage: multer.memoryStorage() });

export async function registerRoutes(app: Express): Promise<Server> {
  // POST /ui-create - Main endpoint for creating ClickUp projects
  app.post("/ui-create", upload.single("figmaJson"), async (req, res) => {
    try {
      const {
        client,
        project,
        slot: slotName,
        figmaFileKey,
        createSpace: createSpaceStr,
      } = req.body;

      // Validate required fields
      if (!client || !project || !slotName) {
        return res.status(400).json({
          error: "Missing required fields: client, project, or slot",
        });
      }

      const slot = { name: slotName };
      const createSpace = createSpaceStr === "true";

      // Extract Figma components
      let components;

      // Check if file was uploaded
      if (req.file) {
        // Use uploaded JSON file
        const fileContent = req.file.buffer.toString("utf-8");
        const figmaData = JSON.parse(fileContent);
        components = await extractComponentsFromJson(figmaData);
      } else if (figmaFileKey && process.env.FIGMA_TOKEN) {
        // Use Figma API
        components = await extractComponentsFromFigmaAPI(figmaFileKey);
      } else {
        return res.status(400).json({
          error:
            "Either upload a figma_min.json file or provide a Figma File Key with FIGMA_TOKEN configured",
        });
      }

      if (components.length === 0) {
        return res.status(400).json({
          error: "No components found in Figma data",
        });
      }

      // Generate task plan with OpenAI
      const taskPlan = await generateTaskPlan(client, project, slot, components);

      // Create ClickUp structure
      const clickup = new ClickUpService();
      const result = await clickup.createProjectStructure(
        project,
        slot.name,
        createSpace,
        taskPlan.tasks
      );

      // Build response
      const response = {
        summary: {
          client: taskPlan.client,
          project: taskPlan.project,
          slot: taskPlan.slot.name,
          components_analyzed: components.length,
          tasks_generated: taskPlan.tasks.length,
          epics_created: result.epics.size,
        },
        created_count: result.createdTasks.length,
        space_id: result.spaceId,
        list_id: result.listId,
        epics: Object.fromEntries(result.epics),
        tasks: result.createdTasks.map((t) => ({
          id: t.id,
          name: t.name,
          url: t.url,
        })),
      };

      res.json(response);
    } catch (error: any) {
      console.error("Error in /ui-create:", error);
      res.status(500).json({
        error: error.message || "Internal server error",
      });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
