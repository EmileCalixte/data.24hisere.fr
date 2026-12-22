import { type APIRequestContext, test as base } from "@playwright/test";
import { backendUrl } from "../servers";

export class AdminApi {
  constructor(
    private readonly request: APIRequestContext,
    private readonly accessToken: string,
  ) {}

  async call<TResponse>(method: string, path: string, data?: object): Promise<TResponse> {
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

export const test = base.extend<{ adminApi: AdminApi }>({
  adminApi: async ({ context, request }, provide) => {
    const { origins } = await context.storageState();
    const accessToken = origins.flatMap((origin) => origin.localStorage).find(({ name }) => name === "accessToken");

    if (!accessToken) {
      throw new Error("No access token found, adminApi can only be used in tests logged in as admin");
    }

    await provide(new AdminApi(request, accessToken.value));
  },
});
