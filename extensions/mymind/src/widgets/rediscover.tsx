import { useEffect, useState } from "react";
import { pickRediscovery } from "../rediscovery";
import { Action, ActionPanel, Cache, Icon, Widget } from "@raycast/api";
import { usePromise } from "@raycast/utils";
import { getCurrentAccessKeyScope, listObjects } from "../api";
import { MyMindObjectSchema } from "../types";
import { CardActions, cardPresentation, openView, useCardPreviews } from "./shared";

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
  const [playing, setPlaying] = useState(false);
  const [shuffle, setShuffle] = useState(0);
  const { data: item, isLoading, error } = usePromise(rediscover, [scope, shuffle], { onError: () => undefined });
  const { previews, loadingPreviews } = useCardPreviews(scope, item ? [item] : []);
  const card = item && !error ? cardPresentation(item, previews[item.id]) : undefined;
  const busy = isLoading || loadingPreviews;
  // Only advance while the widget is live. Give each preview a full interval after loading.
  useEffect(() => {
    if (!playing || busy) return;
    if (error || !item) {
      setPlaying(false);
      return;
    }
    const timer = setTimeout(() => setShuffle((value) => value + 1), 15000);
    return () => clearTimeout(timer);
  }, [playing, busy, error, item, shuffle]);
  const date = item && new Date(item.created);
  const month =
    date && Number.isFinite(date.getTime())
      ? date.toLocaleDateString(undefined, { month: "short", year: "numeric" })
      : undefined;
  return (
    <Widget.Media
      media={
        card
          ? {
              title: card.title,
              artist: [month, card.subtitle].filter(Boolean).join(" · "),
              artwork: card.artwork,
              position: 0,
              observedAt: Date.now(),
              isPlaying: playing,
            }
          : undefined
      }
      isLoading={busy}
      onTogglePlayback={() => setPlaying((value) => !value)}
      actions={
        <ActionPanel>
          {item && !error && <CardActions item={item} />}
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
    </Widget.Media>
  );
}
