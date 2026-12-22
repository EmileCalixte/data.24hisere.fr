import { randomUUID } from "node:crypto";
import type {
  AdminEdition,
  AdminRace,
  AdminRunner,
  CustomRunnerCategory,
  Participant,
  PassageImportRuleWithRaceIds,
} from "@live24hisere/core/types";
import { type AdminApi, test as base } from "./adminApi";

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

  constructor(private readonly api: AdminApi) {}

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
    const { edition } = await this.api.call<{ edition: AdminEdition }>("POST", "/admin/editions", { name, isPublic });

    return edition;
  }

  async createRace(editionId: number, data: Partial<RaceData> = {}): Promise<AdminRace> {
    const { race } = await this.api.call<{ race: AdminRace }>("POST", "/admin/races", {
      ...DEFAULT_RACE_DATA,
      ...data,
      editionId,
    });

    return race;
  }

  async createRunner(data: Partial<RunnerData> = {}): Promise<AdminRunner> {
    const { runner } = await this.api.call<{ runner: AdminRunner }>("POST", "/admin/runners", {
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
    await this.api.call("POST", `/admin/races/${raceId}/runners`, {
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
    await this.api.call("POST", "/admin/passages", {
      raceId: race.id,
      runnerId,
      isHidden: false,
      time: new Date(new Date(race.startTime).getTime() + raceTime * 1000).toISOString(),
      comment: comment ?? null,
    });
  }

  async createCustomCategory(): Promise<CustomRunnerCategory> {
    const { customRunnerCategory } = await this.api.call<{ customRunnerCategory: CustomRunnerCategory }>(
      "POST",
      "/admin/custom-runner-categories",
      { code: this.uniqueCategoryCode(), name: this.uniqueName("Catégorie") },
    );

    return customRunnerCategory;
  }

  async createImportRule(raceIds: number[] = [], isActive = false): Promise<PassageImportRuleWithRaceIds> {
    const { rule } = await this.api.call<{ rule: PassageImportRuleWithRaceIds }>(
      "POST",
      "/admin/passage-import-rules",
      {
        url: this.uniqueDagUrl(),
        isActive,
      },
    );

    await this.api.call("PATCH", `/admin/passage-import-rules/${rule.id}`, { raceIds });

    return { ...rule, raceIds };
  }

  async cleanUp(): Promise<void> {
    const { rules } = await this.api.call<{ rules: PassageImportRuleWithRaceIds[] }>(
      "GET",
      "/admin/passage-import-rules",
    );

    for (const rule of rules.filter(({ url }) => url.startsWith(this.uniqueDagUrl("")))) {
      await this.api.call("DELETE", `/admin/passage-import-rules/${rule.id}`);
    }

    const { runners } = await this.api.call<{ runners: AdminRunner[] }>("GET", "/admin/runners");

    // Deleting a runner also deletes its participations and passages, which makes races deletable
    for (const runner of runners.filter(({ lastname }) => lastname.startsWith(this.uniqueName("")))) {
      await this.api.call("DELETE", `/admin/runners/${runner.id}`);
    }

    const { customRunnerCategories } = await this.api.call<{ customRunnerCategories: CustomRunnerCategory[] }>(
      "GET",
      "/admin/custom-runner-categories",
    );

    for (const category of customRunnerCategories.filter(({ name }) => name.startsWith(this.uniqueName("")))) {
      await this.api.call("DELETE", `/admin/custom-runner-categories/${category.id}`);
    }

    const { editions } = await this.api.call<{ editions: AdminEdition[] }>("GET", "/admin/editions");
    const { races } = await this.api.call<{ races: AdminRace[] }>("GET", "/admin/races");

    for (const edition of editions.filter(({ name }) => name.startsWith(this.uniqueName("")))) {
      for (const race of races.filter(({ editionId }) => editionId === edition.id)) {
        await this.api.call("DELETE", `/admin/races/${race.id}`);
      }

      await this.api.call("DELETE", `/admin/editions/${edition.id}`);
    }
  }
}

export const test = base.extend<{ adminData: AdminData }>({
  adminData: async ({ adminApi }, provide) => {
    const adminData = new AdminData(adminApi);

    await provide(adminData);

    await adminData.cleanUp();
  },
});
