import { useState } from "react";
import { pickRediscovery } from "../rediscovery";
import { Action, ActionPanel, Cache, Icon, Widget } from "@raycast/api";
import { usePromise } from "@raycast/utils";
import { getCurrentAccessKeyScope, listObjects } from "../api";
import { MyMindObjectSchema } from "../types";
import { CardItem, openView, useCardPreviews } from "./shared";

const cache = new Cache({ namespace: "mymind-rediscover" });
const HOUR_MS = 60 * 60 * 1000;

async function rediscover(scope: string, shuffle: number) {
  const raw = cache.get(scope);
  let previous: string | undefined;
  if (raw) {
    try {
      const { at, card } = JSON.parse(raw);
      const item = MyMindObjectSchema.parse(card);
      previous = item.id;
      if (!shuffle && Date.now() - at < HOUR_MS) return item;
    } catch {
      cache.remove(scope);
    }
  }
  const card = await pickRediscovery(listObjects, previous);
  if (card) cache.set(scope, JSON.stringify({ card, at: Date.now() }));
  else cache.remove(scope);
  return card;
}

export default function RediscoverWidget() {
  const scope = getCurrentAccessKeyScope();
  const [shuffle, setShuffle] = useState(0);
  const { data: item, isLoading, error } = usePromise(rediscover, [scope, shuffle], { onError: () => undefined });
  const { previews, loadingPreviews } = useCardPreviews(scope, item ? [item] : []);
  return (
    <Widget.List
      layout="tiles"
      isLoading={isLoading || loadingPreviews}
      actions={
        <ActionPanel>
          <Action
            title="Rediscover Another Card"
            icon={Icon.Shuffle}
            onAction={() => setShuffle((value) => value + 1)}
          />
          <Action title="Search mymind" icon={Icon.MagnifyingGlass} onAction={() => openView("search-mymind")} />
        </ActionPanel>
      }
    >
      <Widget.EmptyState
        title={error ? "Couldn't load a card" : "No saved cards"}
        subtitle={error ? "Refresh to try again" : "Save something in mymind"}
      />
      {item && !error && <CardItem item={item} preview={previews[item.id]} showSource />}
    </Widget.List>
  );
}
