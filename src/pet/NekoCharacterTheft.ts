import "./neko-character-theft.css";

interface Point {
  x: number;
  y: number;
}

interface Character {
  range: Range;
  text: Text;
  offset: number;
  owner: HTMLElement;
  rect: DOMRect;
  character: string;
}

interface Theft {
  target: Character;
  started: number;
  origin: Point;
  pickup: Point;
  play: Point;
  direction: number;
  checkedAt: number;
  overlay?: HTMLSpanElement;
}

const name = "neko-borrowed-character";
const pickupTime = 650;
const dropTime = 1380;
const pawTime = 1740;
const chaseTime = 2260;
const returnTime = 2980;
const restoreTime = 3800;
const finishTime = 4340;
const candidates = ".os-window-content :is(h1, h2, h3, .experience-role)";
const editing =
  "button, a, input, select, textarea, pre, code, summary, [contenteditable], [role=button]";
const distance = (start: Point, end: Point) =>
  Math.hypot(start.x - end.x, start.y - end.y);
const between = (min: number, max: number) => min + Math.random() * (max - min);
const middle = (rect: DOMRect): Point => ({
  x: (rect.left + rect.right) / 2,
  y: (rect.top + rect.bottom) / 2
});
const ease = (t: number) => t * t * (3 - 2 * t);
const travel = (from: Point, to: Point, t: number, lift = 0): Point => ({
  x: from.x + (to.x - from.x) * ease(t),
  y: from.y + (to.y - from.y) * ease(t) - Math.sin(t * Math.PI) * lift
});

function isVisible(owner: HTMLElement, rect: DOMRect) {
  if (rect.width <= 0 || rect.height <= 0) return false;
  const { x, y } = middle(rect);
  const top = document
    .elementsFromPoint(x, y)
    .find((element) => !element.closest("#neko-roaming"));
  return Boolean(top && owner.contains(top));
}

function pickCharacter(desktop: HTMLElement, origin: Point): Character | undefined {
  for (const heading of desktop.querySelectorAll<HTMLElement>(candidates)) {
    if (heading.closest(".os-window-minimized, [inert], [hidden]")) continue;
    const box = heading.getBoundingClientRect();
    const closest = {
      x: Math.min(box.right, Math.max(box.left, origin.x)),
      y: Math.min(box.bottom, Math.max(box.top, origin.y))
    };
    if (distance(origin, closest) > 84) continue;
    const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
    let node: Text | null;
    while ((node = walker.nextNode() as Text | null)) {
      const owner = node.parentElement;
      if (!owner || owner.closest(editing) || owner.closest("[aria-hidden=true]"))
        continue;
      const matches = Array.from(node.data.matchAll(/[A-Za-z0-9]/g)).slice(0, 64);
      for (const match of matches) {
        const offset = match.index;
        if (offset === undefined) continue;
        const range = document.createRange();
        range.setStart(node, offset);
        range.setEnd(node, offset + 1);
        const rect = range.getBoundingClientRect();
        const point = middle(rect);
        if (
          distance(origin, point) > 78 ||
          Math.abs(origin.y - point.y) > 57 ||
          !isVisible(owner, rect)
        )
          continue;
        return { range, text: node, offset, character: match[0], owner, rect };
      }
    }
  }
  return undefined;
}

function coverCharacter(desktop: HTMLElement, target: Character, scale: number) {
  CSS.highlights.set(name, new Highlight(target.range));
  const effect = document.createElement("span");
  effect.className = "neko-borrowed-character";
  effect.setAttribute("aria-hidden", "true");
  effect.textContent = target.character;
  const style = getComputedStyle(target.owner);
  effect.style.fontFamily = style.fontFamily;
  effect.style.fontSize = style.fontSize;
  effect.style.fontWeight = style.fontWeight;
  effect.style.fontStyle = style.fontStyle;
  effect.style.lineHeight = `${target.rect.height / scale}px`;
  effect.style.color = style.color;
  effect.style.textTransform = style.textTransform;
  desktop.append(effect);
  return effect;
}

export function createNekoCharacterTheft(desktop: HTMLElement, scale: number) {
  let current: Theft | undefined;
  let next = performance.now() + between(26_000, 48_000);

  function restore(theft: Theft) {
    if (!theft.overlay) return;
    CSS.highlights.delete(name);
    theft.overlay.remove();
    theft.overlay = undefined;
  }

  const cancel = () => {
    if (current) restore(current);
    current = undefined;
    next = performance.now() + between(26_000, 48_000);
  };

  return {
    cancel,
    advance(now: number, origin: Point, eligible = true): Point | undefined {
      if (!current) {
        if (
          now < next ||
          !eligible ||
          !("highlights" in CSS) ||
          typeof Highlight === "undefined"
        )
          return;
        const target = pickCharacter(desktop, origin);
        if (!target) {
          next = now + between(5_000, 10_000);
          return;
        }
        const glyph = middle(target.rect);
        const direction = glyph.x > innerWidth / 2 ? -1 : 1;
        const pickup = { x: glyph.x - 13 * direction * scale, y: glyph.y + scale };
        current = {
          target,
          started: now,
          origin,
          pickup,
          play: {
            x: pickup.x + 33 * direction,
            y: Math.min(innerHeight - 32, pickup.y + 11)
          },
          direction,
          checkedAt: now
        };
      }

      const theft = current;
      const elapsed = now - theft.started;
      const { target, pickup, play, direction } = theft;
      if (!target.text.isConnected) {
        cancel();
        return;
      }
      if (now - theft.checkedAt > 150) {
        theft.checkedAt = now;
        const rect = target.range.getBoundingClientRect();
        if (
          target.text.data[target.offset] !== target.character ||
          distance(middle(rect), middle(target.rect)) > 2 ||
          !isVisible(target.owner, rect)
        ) {
          cancel();
          return;
        }
      }
      if (elapsed >= finishTime) {
        cancel();
        return theft.origin;
      }
      if (elapsed >= restoreTime) {
        restore(theft);
        return travel(
          pickup,
          theft.origin,
          (elapsed - restoreTime) / (finishTime - restoreTime),
          8
        );
      }
      if (elapsed < pickupTime)
        return travel(theft.origin, pickup, elapsed / pickupTime, 13);

      theft.overlay ??= coverCharacter(desktop, target, scale);
      const mouth = ({ x, y }: Point): Point => ({
        x: x + 13 * direction * scale,
        y: y - scale
      });
      const dropped = { x: play.x + 17 * direction, y: play.y + 21 };
      const batted = { x: play.x + 53 * direction, y: dropped.y };
      const catchPoint = { x: batted.x - 13 * direction, y: batted.y + 1 };
      let pet: Point;
      let character: Point;
      if (elapsed < dropTime) {
        pet = travel(pickup, play, (elapsed - pickupTime) / (dropTime - pickupTime), 9);
        character = mouth(pet);
      } else if (elapsed < pawTime) {
        pet = play;
        character = travel(
          mouth(play),
          dropped,
          (elapsed - dropTime) / (pawTime - dropTime)
        );
      } else if (elapsed < chaseTime) {
        pet = travel(
          play,
          { x: play.x + 12 * direction, y: play.y },
          (elapsed - pawTime) / (chaseTime - pawTime),
          4
        );
        character = travel(
          dropped,
          batted,
          (elapsed - pawTime) / (chaseTime - pawTime),
          18
        );
      } else if (elapsed < returnTime) {
        pet = travel(
          { x: play.x + 12 * direction, y: play.y },
          catchPoint,
          (elapsed - chaseTime) / (returnTime - chaseTime),
          13
        );
        character = batted;
      } else {
        pet = travel(
          catchPoint,
          pickup,
          (elapsed - returnTime) / (restoreTime - returnTime),
          12
        );
        character = mouth(pet);
      }
      const box = desktop.getBoundingClientRect();
      theft.overlay.style.transform = `translate(${(character.x - box.left) / scale}px, ${(character.y - box.top) / scale}px) translate(-50%, -50%)`;
      return pet;
    }
  };
}
