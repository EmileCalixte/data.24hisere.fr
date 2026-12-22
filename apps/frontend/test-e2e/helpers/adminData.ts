import { type APIRequestContext, test as base } from "@playwright/test";
import { randomUUID } from "node:crypto";
import type { AdminEdition, AdminRace } from "@live24hisere/core/types";
import { backendUrl } from "../servers";

/**
 * Prefix of the names of all editions created by tests. Tests relying on the initial data must ignore them.
 */
export const E2E_PREFIX = "E2E";

type RaceData = Omit<AdminRace, "id" | "editionId">;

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
 * Creates entities through the API. All editions named with `uniqueName`, and their races, are deleted when the test
 * ends, including the ones created through the UI.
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

  async cleanUp(): Promise<void> {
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
