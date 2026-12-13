import { Action, ActionPanel, Icon, launchCommand, LaunchType, Widget } from "@raycast/api";
import { showFailureToast, usePromise } from "@raycast/utils";
import { getObjectDisplayTitle } from "../display-title";
import { getMymindObjectUrl, getObjectIcon, getObjectSubtitle, getObjectTypeLabel } from "../helpers";
import { getObjectScreenshotUrls, getObjectThumbnailUrls } from "../api";
import { getObjectKind } from "../object-kind";
import { getQuotation, getTextCard } from "../text-card";
import type { MyMindObject } from "../types";

export async function openView(name: "top-of-mind" | "search-mymind", objectId?: string) {
  try {
    await launchCommand({ name, type: LaunchType.UserInitiated, context: objectId ? { objectId } : undefined });
  } catch (error) {
    await showFailureToast(error, {
      title: "Couldn't open mymind",
      message: "Check that the command is enabled in Raycast Settings.",
    });
  }
}

async function loadPreviews(scope: string, ids: string[]) {
  const thumbnails = await getObjectThumbnailUrls(ids);
  const screenshots = await getObjectScreenshotUrls(ids.filter((id) => !thumbnails[id]));
  return { scope, urls: { ...screenshots, ...thumbnails } };
}

export function useCardPreviews(scope: string, items: MyMindObject[]) {
  const ids = items.filter((item) => getObjectKind(item) !== "note" && !getQuotation(item)).map((item) => item.id);
  const { data, isLoading } = usePromise(loadPreviews, [scope, ids], { execute: ids.length > 0 });
  return { previews: data?.scope === scope ? data.urls : {}, loadingPreviews: ids.length > 0 && isLoading };
}

function cardPresentation(item: MyMindObject, preview?: string) {
  const quote = getQuotation(item);
  const note = typeof item.content?.body === "string" ? item.content.body.trim() : "";
  const title = quote ? "“" + quote.body + "”" : item.title?.trim() || note || getObjectDisplayTitle(item);
  const subtitle = quote?.name || getObjectSubtitle(item) || getObjectTypeLabel(item);
  return {
    title: title.replace(/\s+/g, " ").slice(0, 160),
    subtitle,
    artwork: getTextCard(item, quote) ?? preview ?? getObjectIcon(item),
  };
}

export function CardItem({
  item,
  preview,
  showSource = false,
}: {
  item: MyMindObject;
  preview?: string;
  showSource?: boolean;
}) {
  const { title, subtitle, artwork } = cardPresentation(item, preview);
  const date = new Date(item.created);
  const month = Number.isFinite(date.getTime())
    ? date.toLocaleDateString(undefined, { month: "short", year: "numeric" })
    : undefined;
  return (
    <Widget.List.Item
      id={item.id}
      title={title}
      icon={{ value: artwork, tooltip: subtitle }}
      subtitle={showSource ? [month, subtitle].filter(Boolean).join(" · ") : undefined}
      actions={
        <ActionPanel>
          <Action title="Show Details" icon={Icon.Sidebar} onAction={() => openView("search-mymind", item.id)} />
          <Action.OpenInBrowser title="Open in mymind" url={getMymindObjectUrl(item.id)} />
        </ActionPanel>
      }
    />
  );
}
