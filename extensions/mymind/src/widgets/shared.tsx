import { Action, ActionPanel, Icon, launchCommand, LaunchType, Widget } from "@raycast/api";
import { showFailureToast } from "@raycast/utils";
import { getObjectDisplayTitle } from "../display-title";
import { getMymindObjectUrl, getObjectIcon, getObjectSubtitle, getObjectTypeLabel } from "../helpers";
import { getQuotation } from "../text-card";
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

export function CardItem({ item, rediscover = false }: { item: MyMindObject; rediscover?: boolean }) {
  const quote = getQuotation(item);
  const note = typeof item.content?.body === "string" ? item.content.body.trim() : "";
  const title = quote ? "“" + quote.body + "”" : item.title?.trim() || note || getObjectDisplayTitle(item);
  const subtitle = quote?.name || getObjectSubtitle(item) || getObjectTypeLabel(item);
  const date = new Date(item.created);
  return (
    <Widget.List.Item
      id={item.id}
      title={title.replace(/\s+/g, " ").slice(0, 160)}
      icon={{ value: quote ? Icon.QuoteBlock : getObjectIcon(item), tooltip: subtitle }}
      subtitle={
        rediscover && Number.isFinite(date.getTime())
          ? date.toLocaleDateString(undefined, { month: "short", year: "numeric" }) + " · " + subtitle
          : undefined
      }
      actions={
        <ActionPanel>
          <Action title="Show Details" icon={Icon.Sidebar} onAction={() => openView("search-mymind", item.id)} />
          <Action.OpenInBrowser title="Open in mymind" url={getMymindObjectUrl(item.id)} />
        </ActionPanel>
      }
    />
  );
}
