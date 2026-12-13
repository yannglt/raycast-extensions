import { Action, ActionPanel, Cache, Icon, Widget } from "@raycast/api";
import { usePromise } from "@raycast/utils";
import { z } from "zod";
import { getCurrentAccessKeyScope, listObjects } from "../api";
import { adjacentIndex, rediscoveryCards } from "../rediscovery";
import { MyMindObjectSchema } from "../types";
import { CardActions, cardPresentation, openView, useCardPreviews } from "./shared";

const cache = new Cache({ namespace: "mymind-rediscover" });
const HOUR_MS = 60 * 60 * 1000;
const Deck = z
  .object({
    at: z.number(),
    cards: z.array(MyMindObjectSchema).min(1).max(12),
    index: z.number().int().nonnegative(),
  })
  .refine(({ cards, index }) => index < cards.length);

async function rediscover(scope: string) {
  const raw = cache.get(scope);
  let previous: string | undefined;
  if (raw) {
    try {
      const deck = Deck.parse(JSON.parse(raw));
      if (Date.now() - deck.at < HOUR_MS) return { scope, ...deck };
      previous = deck.cards[deck.index].id;
    } catch {
      cache.remove(scope);
    }
  }
  const cards = await rediscoveryCards(listObjects, previous);
  if (!cards.length) {
    cache.remove(scope);
    return;
  }
  const deck = { at: Date.now(), cards, index: 0 };
  cache.set(scope, JSON.stringify(deck));
  return { scope, ...deck };
}

export default function RediscoverWidget() {
  const scope = getCurrentAccessKeyScope();
  const { data, isLoading, error, revalidate } = usePromise(rediscover, [scope], { onError: () => undefined });
  const deck = data?.scope === scope && !error ? data : undefined;
  const item = deck?.cards[deck.index];
  const { previews, loadingPreviews } = useCardPreviews(scope, item ? [item] : []);
  const card = item && cardPresentation(item, previews[item.id]);

  async function move(direction: 1 | -1) {
    if (!deck) return;
    const { at, cards, index } = deck;
    cache.set(scope, JSON.stringify({ at, cards, index: adjacentIndex(index, direction, cards.length) }));
    await revalidate();
  }

  return (
    <Widget.List
      layout="tiles"
      isLoading={isLoading || loadingPreviews}
      actions={
        <ActionPanel>
          {deck && deck.cards.length > 1 && (
            <>
              <Action
                title="Next Card"
                icon={Icon.ArrowRight}
                shortcut={{ macOS: { modifiers: ["cmd"], key: "]" }, Windows: { modifiers: ["ctrl"], key: "]" } }}
                onAction={() => move(1)}
              />
              <Action
                title="Previous Card"
                icon={Icon.ArrowLeft}
                shortcut={{ macOS: { modifiers: ["cmd"], key: "[" }, Windows: { modifiers: ["ctrl"], key: "[" } }}
                onAction={() => move(-1)}
              />
            </>
          )}
          <Action
            title="Shuffle Cards"
            icon={Icon.Shuffle}
            onAction={async () => {
              if (deck) cache.set(scope, JSON.stringify({ ...deck, at: 0 }));
              await revalidate();
            }}
          />
          <Action title="Search mymind" icon={Icon.MagnifyingGlass} onAction={() => openView("search-mymind")} />
        </ActionPanel>
      }
    >
      <Widget.EmptyState
        title={error ? "Couldn't load a card" : "No saved cards"}
        subtitle={error ? "Refresh to try again" : "Save something in mymind"}
      />
      {deck && item && card && (
        <Widget.List.Item
          id={item.id}
          title={card.title}
          icon={{ value: card.artwork, tooltip: card.subtitle }}
          subtitle={deck.cards.length > 1 ? `${deck.index + 1} / ${deck.cards.length}` : undefined}
          actions={
            <ActionPanel>
              <CardActions item={item} />
            </ActionPanel>
          }
        />
      )}
    </Widget.List>
  );
}
