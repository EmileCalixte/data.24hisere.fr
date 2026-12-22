import type { DisabledAppData, GlobalInformationMessageData } from "@live24hisere/core/types";
import { test as base } from "./adminApi";

/**
 * Restores the global settings at the end of each test
 */
export const test = base.extend<{ restoreGlobalSettings: undefined }>({
  restoreGlobalSettings: [
    async ({ adminApi }, provide) => {
      const disabledAppData = await adminApi.call<DisabledAppData>("GET", "/admin/disabled-app");
      const messageData = await adminApi.call<GlobalInformationMessageData>("GET", "/admin/global-information-message");

      await provide(undefined);

      await adminApi.call("PATCH", "/admin/disabled-app", disabledAppData);
      await adminApi.call("PATCH", "/admin/global-information-message", messageData);
    },
    { auto: true },
  ],
});
