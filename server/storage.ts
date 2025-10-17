import { 
  type User, 
  type InsertUser,
  type JobRun,
  type InsertJobRun,
  type TaskResult,
  type InsertTaskResult,
  jobRuns,
  taskResults
} from "@shared/schema";
import { db } from "./db";
import { eq, desc } from "drizzle-orm";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Job runs
  createJobRun(jobRun: InsertJobRun): Promise<JobRun>;
  getJobRun(id: string): Promise<JobRun | undefined>;
  getAllJobRuns(): Promise<JobRun[]>;
  updateJobRunStatus(id: string, status: string): Promise<void>;
  
  // Task results
  createTaskResult(taskResult: InsertTaskResult): Promise<TaskResult>;
  getTaskResultsByJobId(jobId: string): Promise<TaskResult[]>;
  updateTaskStatus(clickupTaskId: string, status: string): Promise<void>;
}

export class DbStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    return undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    throw new Error("Not implemented");
  }

  // Job runs
  async createJobRun(jobRun: InsertJobRun): Promise<JobRun> {
    const [created] = await db.insert(jobRuns).values(jobRun).returning();
    return created;
  }

  async getJobRun(id: string): Promise<JobRun | undefined> {
    const [jobRun] = await db.select().from(jobRuns).where(eq(jobRuns.id, id));
    return jobRun;
  }

  async getAllJobRuns(): Promise<JobRun[]> {
    return db.select().from(jobRuns).orderBy(desc(jobRuns.createdAt));
  }

  async updateJobRunStatus(id: string, status: string): Promise<void> {
    await db.update(jobRuns).set({ syncStatus: status }).where(eq(jobRuns.id, id));
  }

  // Task results
  async createTaskResult(taskResult: InsertTaskResult): Promise<TaskResult> {
    const [created] = await db.insert(taskResults).values(taskResult).returning();
    return created;
  }

  async getTaskResultsByJobId(jobId: string): Promise<TaskResult[]> {
    return db.select().from(taskResults).where(eq(taskResults.jobId, jobId));
  }

  async updateTaskStatus(clickupTaskId: string, status: string): Promise<void> {
    await db.update(taskResults).set({ taskStatus: status }).where(eq(taskResults.clickupTaskId, clickupTaskId));
  }
}

export const storage = new DbStorage();
