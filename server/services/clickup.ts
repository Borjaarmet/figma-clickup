import fetch from "node-fetch";

const CLICKUP_API_BASE = "https://api.clickup.com/api/v2";

interface ClickUpTask {
  id: string;
  name: string;
  url: string;
  status: {
    status: string;
  };
}

interface CreateTaskResponse {
  id: string;
  name: string;
  url: string;
}

export class ClickUpService {
  private token: string;
  private teamId?: string;
  private spaceId?: string;
  private folderId?: string;
  private listId?: string;
  private customFields: {
    componentId?: string;
    variant?: string;
    estimateH?: string;
    slot?: string;
  };

  constructor() {
    this.token = process.env.CLICKUP_TOKEN!;
    this.teamId = process.env.CLICKUP_TEAM_ID;
    this.spaceId = process.env.CLICKUP_SPACE_ID;
    this.folderId = process.env.CLICKUP_FOLDER_ID;
    this.listId = process.env.CLICKUP_LIST_ID;
    
    this.customFields = {
      componentId: process.env.CF_COMPONENT_ID,
      variant: process.env.CF_VARIANT,
      estimateH: process.env.CF_ESTIMATE_H,
      slot: process.env.CF_SLOT,
    };
  }

  private async fetch(endpoint: string, options: any = {}): Promise<any> {
    const url = `${CLICKUP_API_BASE}${endpoint}`;
    const response = await fetch(url, {
      ...options,
      headers: {
        "Authorization": this.token,
        "Content-Type": "application/json",
        ...options.headers,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`ClickUp API error (${response.status}): ${errorText}`);
    }

    return response.json();
  }

  async createSpace(projectName: string): Promise<string> {
    if (!this.teamId) {
      throw new Error("CLICKUP_TEAM_ID is required to create a Space");
    }

    const data = await this.fetch(`/team/${this.teamId}/space`, {
      method: "POST",
      body: JSON.stringify({
        name: projectName,
        multiple_assignees: true,
        features: {
          due_dates: { enabled: true },
          time_tracking: { enabled: true },
          tags: { enabled: true },
          custom_fields: { enabled: true },
        },
      }),
    });

    return data.id;
  }

  async createList(spaceId: string, listName: string): Promise<string> {
    const data = await this.fetch(`/space/${spaceId}/list`, {
      method: "POST",
      body: JSON.stringify({
        name: listName,
      }),
    });

    return data.id;
  }

  async createTask(
    listId: string,
    name: string,
    description: string = "",
    parentTaskId?: string
  ): Promise<CreateTaskResponse> {
    const body: any = {
      name,
      description,
      status: "To Do",
      notify_all: false,
    };

    if (parentTaskId) {
      body.parent = parentTaskId;
    }

    const data = await this.fetch(`/list/${listId}/task`, {
      method: "POST",
      body: JSON.stringify(body),
    });

    return {
      id: data.id,
      name: data.name,
      url: data.url,
    };
  }

  async setCustomField(
    taskId: string,
    fieldId: string,
    value: string | number
  ): Promise<void> {
    await this.fetch(`/task/${taskId}/field/${fieldId}`, {
      method: "POST",
      body: JSON.stringify({ value }),
    });
  }

  async createProjectStructure(
    projectName: string,
    slotName: string,
    createNewSpace: boolean,
    tasks: Array<{
      title: string;
      component_id: string;
      variant: string | null;
      estimate_h: number;
      assignee: string;
      status: string;
      parent_epic: string;
    }>
  ): Promise<{
    spaceId?: string;
    listId: string;
    epics: Map<string, string>;
    createdTasks: CreateTaskResponse[];
  }> {
    let spaceId = this.spaceId;
    let listId = this.listId;

    // Create new space if requested and TEAM_ID is available
    if (createNewSpace && this.teamId) {
      spaceId = await this.createSpace(projectName);
    }

    // Create list if needed
    if (!listId && spaceId) {
      listId = await this.createList(spaceId, slotName);
    }

    if (!listId) {
      throw new Error(
        "No list ID available. Either provide CLICKUP_LIST_ID or CLICKUP_SPACE_ID with createSpace=true"
      );
    }

    // Group tasks by parent epic
    const epicGroups = new Map<string, typeof tasks>();
    for (const task of tasks) {
      const epic = task.parent_epic;
      if (!epicGroups.has(epic)) {
        epicGroups.set(epic, []);
      }
      epicGroups.get(epic)!.push(task);
    }

    const epics = new Map<string, string>();
    const createdTasks: CreateTaskResponse[] = [];

    // Create epics (parent tasks) and subtasks
    for (const [epicName, epicTasks] of Array.from(epicGroups.entries())) {
      // Create epic/parent task
      const epicTask = await this.createTask(
        listId,
        `Epic: ${epicName}`,
        `Parent epic for ${epicName} page components`
      );
      epics.set(epicName, epicTask.id);
      createdTasks.push(epicTask);

      // Create subtasks
      for (const task of epicTasks) {
        const subtask = await this.createTask(
          listId,
          task.title,
          `Component: ${task.component_id}${task.variant ? ` (${task.variant})` : ""}\nEstimate: ${task.estimate_h}h`,
          epicTask.id
        );
        createdTasks.push(subtask);

        // Set custom fields if configured
        if (this.customFields.componentId) {
          await this.setCustomField(
            subtask.id,
            this.customFields.componentId,
            task.component_id
          );
        }

        if (this.customFields.variant && task.variant) {
          await this.setCustomField(
            subtask.id,
            this.customFields.variant,
            task.variant
          );
        }

        if (this.customFields.estimateH) {
          await this.setCustomField(
            subtask.id,
            this.customFields.estimateH,
            task.estimate_h
          );
        }

        if (this.customFields.slot) {
          await this.setCustomField(
            subtask.id,
            this.customFields.slot,
            slotName
          );
        }
      }
    }

    return {
      spaceId: createNewSpace ? spaceId : undefined,
      listId,
      epics,
      createdTasks,
    };
  }
}
