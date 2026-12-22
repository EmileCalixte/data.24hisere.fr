import { type APIRequestContext, test as base } from "@playwright/test";
import { randomUUID } from "node:crypto";
import type {
  AdminEdition,
  AdminRace,
  AdminRunner,
  CustomRunnerCategory,
  Participant,
  PassageImportRuleWithRaceIds,
} from "@live24hisere/core/types";
import { backendUrl } from "../servers";

/**
 * Included in the names of all editions, runners (lastname) and custom categories, and in the URLs of all passage import
 * rules created by tests. Tests relying on the initial data must ignore them.
 */
export const E2E_PREFIX = "E2E";

type RaceData = Omit<AdminRace, "id" | "editionId">;

type RunnerData = Omit<AdminRunner, "id" | "lastname">;

type ParticipantData = Pick<Participant, "customCategoryId" | "stopped" | "finalDistance">;

const DEFAULT_RUNNER_DATA: RunnerData = {
  firstname: "Camille",
  gender: "F",
  birthYear: "1980",
  countryCode: "FRA",
  duvRunnerId: null,
  isPublic: true,
};

const DEFAULT_RACE_DATA: RaceData = {
  name: "Course E2E",
  isPublic: false,
  startTime: "2020-04-04T07:00:00.000Z",
  duration: 21600,
  initialDistance: "100",
  lapDistance: "1000",
  isImmediateStop: false,
  isBasicRanking: false,
};

/**
 * Creates entities through the API. All editions, runners and custom categories named with `uniqueName`, with their
 * races, participations and passages, and all passage import rules using `uniqueDagUrl`, are deleted when the test ends,
 * including the ones created through the UI.
 */
class AdminData {
  private readonly testId = randomUUID().slice(0, 8);

  constructor(
    private readonly request: APIRequestContext,
    private readonly accessToken: string,
  ) {}

  uniqueName(label: string): string {
    return `${E2E_PREFIX} ${this.testId} ${label}`;
  }

  uniqueCategoryCode(): string {
    return randomUUID().slice(0, 4).toUpperCase();
  }

  /**
   * Nothing listens on this port, so nothing can be imported even if the rule is active
   */
  uniqueDagUrl(filename = "dag.txt"): string {
    return `http://localhost:1/${E2E_PREFIX}-${this.testId}/${filename}`;
  }

  async createEdition(name = this.uniqueName("Edition"), isPublic = false): Promise<AdminEdition> {
    const { edition } = await this.call<{ edition: AdminEdition }>("POST", "/admin/editions", { name, isPublic });

    return edition;
  }

  async createRace(editionId: number, data: Partial<RaceData> = {}): Promise<AdminRace> {
    const { race } = await this.call<{ race: AdminRace }>("POST", "/admin/races", {
      ...DEFAULT_RACE_DATA,
      ...data,
      editionId,
    });

    return race;
  }

  async createRunner(data: Partial<RunnerData> = {}): Promise<AdminRunner> {
    const { runner } = await this.call<{ runner: AdminRunner }>("POST", "/admin/runners", {
      ...DEFAULT_RUNNER_DATA,
      ...data,
      lastname: this.uniqueName("Coureur"),
    });

    return runner;
  }

  async addParticipant(
    raceId: number,
    runnerId: number,
    bibNumber: number,
    data: Partial<ParticipantData> = {},
  ): Promise<void> {
    await this.call("POST", `/admin/races/${raceId}/runners`, {
      customCategoryId: null,
      stopped: false,
      finalDistance: "0",
      ...data,
      runnerId,
      bibNumber,
    });
  }

  /**
   * @param raceTime The race time of the passage, in seconds
   */
  async createPassage(race: AdminRace, runnerId: number, raceTime: number, comment?: string): Promise<void> {
    await this.call("POST", "/admin/passages", {
      raceId: race.id,
      runnerId,
      isHidden: false,
      time: new Date(new Date(race.startTime).getTime() + raceTime * 1000).toISOString(),
      comment: comment ?? null,
    });
  }

  async createCustomCategory(): Promise<CustomRunnerCategory> {
    const { customRunnerCategory } = await this.call<{ customRunnerCategory: CustomRunnerCategory }>(
      "POST",
      "/admin/custom-runner-categories",
      { code: this.uniqueCategoryCode(), name: this.uniqueName("Catégorie") },
    );

    return customRunnerCategory;
  }

  async createImportRule(raceIds: number[] = [], isActive = false): Promise<PassageImportRuleWithRaceIds> {
    const { rule } = await this.call<{ rule: PassageImportRuleWithRaceIds }>("POST", "/admin/passage-import-rules", {
      url: this.uniqueDagUrl(),
      isActive,
    });

    await this.call("PATCH", `/admin/passage-import-rules/${rule.id}`, { raceIds });

    return { ...rule, raceIds };
  }

  async cleanUp(): Promise<void> {
    const { rules } = await this.call<{ rules: PassageImportRuleWithRaceIds[] }>("GET", "/admin/passage-import-rules");

    for (const rule of rules.filter(({ url }) => url.startsWith(this.uniqueDagUrl("")))) {
      await this.call("DELETE", `/admin/passage-import-rules/${rule.id}`);
    }

    const { runners } = await this.call<{ runners: AdminRunner[] }>("GET", "/admin/runners");

    // Deleting a runner also deletes its participations and passages, which makes races deletable
    for (const runner of runners.filter(({ lastname }) => lastname.startsWith(this.uniqueName("")))) {
      await this.call("DELETE", `/admin/runners/${runner.id}`);
    }

    const { customRunnerCategories } = await this.call<{ customRunnerCategories: CustomRunnerCategory[] }>(
      "GET",
      "/admin/custom-runner-categories",
    );

    for (const category of customRunnerCategories.filter(({ name }) => name.startsWith(this.uniqueName("")))) {
      await this.call("DELETE", `/admin/custom-runner-categories/${category.id}`);
    }

    const { editions } = await this.call<{ editions: AdminEdition[] }>("GET", "/admin/editions");
    const { races } = await this.call<{ races: AdminRace[] }>("GET", "/admin/races");

    for (const edition of editions.filter(({ name }) => name.startsWith(this.uniqueName("")))) {
      for (const race of races.filter(({ editionId }) => editionId === edition.id)) {
        await this.call("DELETE", `/admin/races/${race.id}`);
      }

      await this.call("DELETE", `/admin/editions/${edition.id}`);
    }
  }

  private async call<TResponse>(method: string, path: string, data?: object): Promise<TResponse> {
    const response = await this.request.fetch(`${backendUrl}${path}`, {
      method,
      data,
      headers: { Authorization: this.accessToken },
    });

    if (!response.ok()) {
      throw new Error(`${method} ${path} failed with status ${response.status()}: ${await response.text()}`);
    }

    return (response.status() === 204 ? undefined : await response.json()) as TResponse;
  }
}

export const test = base.extend<{ adminData: AdminData }>({
  adminData: async ({ context, request }, provide) => {
    const { origins } = await context.storageState();
    const accessToken = origins.flatMap((origin) => origin.localStorage).find(({ name }) => name === "accessToken");

    if (!accessToken) {
      throw new Error("No access token found, adminData can only be used in authenticated tests");
    }

    const adminData = new AdminData(request, accessToken.value);

    await provide(adminData);

    await adminData.cleanUp();
  },
});
