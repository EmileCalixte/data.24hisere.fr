import type {
  EventTrackingData,
  TrackedEventLabel,
  TrackedEventWithDataLabel,
  TrackedEventWithoutDataLabel,
} from "../../types/EventTracking";

async function trackEventAsync(eventName: string, eventData = {}): Promise<string | undefined> {
  // The umami script may not be loaded (blocked by an ad blocker, or not configured in some environments)
  if (typeof umami === "undefined") {
    return undefined;
  }

  return await umami.track(eventName, eventData);
}

export function trackEvent(eventName: TrackedEventWithoutDataLabel): void;
export function trackEvent<TEvent extends TrackedEventWithDataLabel>(
  eventName: TEvent,
  eventData: EventTrackingData[TEvent],
): void;
export function trackEvent(eventName: TrackedEventLabel, eventData?: object): void {
  void trackEventAsync(eventName, eventData);
}
