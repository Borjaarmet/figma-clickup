import type { Express } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import { generateTaskPlan } from "./services/openai";
import { ClickUpService } from "./services/clickup";
import {
  extractComponentsFromJson,
  extractComponentsFromFigmaAPI,
} from "./services/figma";
import { storage } from "./storage";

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

      // Save job run to database
      const jobRun = await storage.createJobRun({
        client,
        project,
        slot: slot.name,
        figmaData: req.file ? JSON.parse(req.file.buffer.toString("utf-8")) : components,
        spaceId: undefined,
        listId: undefined,
        syncStatus: "pending",
      });

      // Create ClickUp structure
      const clickup = new ClickUpService();
      const result = await clickup.createProjectStructure(
        project,
        slot.name,
        createSpace,
        taskPlan.tasks
      );

      // Update job run with space/list IDs and status
      await storage.updateJobRunStatus(jobRun.id, "synced");
      
      // Save task results
      for (const task of result.createdTasks) {
        await storage.createTaskResult({
          jobId: jobRun.id,
          clickupTaskId: task.id,
          taskName: task.name,
          taskUrl: task.url,
          taskStatus: "To Do",
        });
      }

      // Build response
      const response = {
        job_id: jobRun.id,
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

  // GET /api/jobs - Get all job runs for audit log
  app.get("/api/jobs", async (req, res) => {
    try {
      const jobs = await storage.getAllJobRuns();
      res.json(jobs);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // GET /api/jobs/:id - Get single job run with tasks
  app.get("/api/jobs/:id", async (req, res) => {
    try {
      const job = await storage.getJobRun(req.params.id);
      if (!job) {
        return res.status(404).json({ error: "Job not found" });
      }
      const tasks = await storage.getTaskResultsByJobId(req.params.id);
      res.json({ ...job, tasks });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // POST /api/jobs/:id/rerun - Re-run a job with different slot/list
  app.post("/api/jobs/:id/rerun", async (req, res) => {
    try {
      const { slot, listId } = req.body;
      
      const originalJob = await storage.getJobRun(req.params.id);
      if (!originalJob) {
        return res.status(404).json({ error: "Job not found" });
      }

      // Extract components from stored Figma data
      const components = await extractComponentsFromJson(originalJob.figmaData as any);

      // Generate new task plan
      const taskPlan = await generateTaskPlan(
        originalJob.client,
        originalJob.project,
        { name: slot || originalJob.slot },
        components
      );

      // Create new job run
      const jobRun = await storage.createJobRun({
        client: originalJob.client,
        project: originalJob.project,
        slot: slot || originalJob.slot,
        figmaData: originalJob.figmaData,
        spaceId: originalJob.spaceId,
        listId: listId || originalJob.listId,
        syncStatus: "pending",
      });

      // Create ClickUp tasks
      const clickup = new ClickUpService();
      const result = await clickup.createProjectStructure(
        originalJob.project,
        slot || originalJob.slot,
        false,
        taskPlan.tasks
      );

      // Update status and save tasks
      await storage.updateJobRunStatus(jobRun.id, "synced");
      for (const task of result.createdTasks) {
        await storage.createTaskResult({
          jobId: jobRun.id,
          clickupTaskId: task.id,
          taskName: task.name,
          taskUrl: task.url,
          taskStatus: "To Do",
        });
      }

      res.json({
        job_id: jobRun.id,
        message: "Job re-run successfully",
        created_count: result.createdTasks.length,
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
