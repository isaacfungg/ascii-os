import {
  memo,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent
} from "react";
import { Rnd } from "react-rnd";
import {
  defaultPetPosition,
  movePetPosition,
  readPetPosition,
  type PetPosition
} from "./position";
import { placePetPanel, type PetPanelSide } from "./panel-placement";
import { NekoPanel, petSections, type PetSection } from "./NekoPanel";
import { NekoBar, NekoPixel } from "./NekoPixel";
import { getNekoSpriteCenter, NekoRoaming } from "./NekoDesktopSprite";
import { NekoBeamSprite } from "./NekoBeamSprite";
import type { NekoAbduction } from "~/shell/UfoEncounter";
import { usePet } from "./usePet";
import type { Pet, PetAction, PetPose } from "./progress";
import "~/styles/neko.css";

const storageKey = `ascii-os:neko-position:v1:${new URL(".", document.baseURI).pathname}`;

function restorePosition() {
  try {
    return readPetPosition(localStorage.getItem(storageKey));
  } catch {
    return defaultPetPosition;
  }
}

function DeviceSilhouette() {
  return (
    <svg
      className="neko-shell"
      viewBox="0 0 96 118"
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path
        className="neko-body"
        d="M11 2h74v2h4v3h3v4h2v96h-2v4h-3v3h-4v2H11v-2H7v-3H4v-4H2V11h2V7h3V4h4z"
      />
      <g className="neko-edge-shade">
        <text x="6" y="30">
          :
        </text>
        <text x="6" y="50">
          .
        </text>
        <text x="6" y="69">
          :
        </text>
        <text x="87" y="30">
          :
        </text>
        <text x="88" y="51">
          .
        </text>
        <text x="87" y="69">
          :
        </text>
      </g>
    </svg>
  );
}

function CatSprite({ pose, bow }: { pose: PetPose | "confused"; bow: boolean }) {
  return (
    <svg
      className="neko-cat"
      data-pose={pose}
      viewBox="0 0 24 24"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <g className="neko-cat-body">
        <path
          className="neko-cat-fur"
          d="M14 18h4v-1h1v-3h1v-1h2v1h1v2h-2v3h-1v1h-2v1h-4z"
        />
        <path
          className="neko-cat-fur"
          d={
            pose === "sleep"
              ? "M4 17h2v-2h9v1h3v2h1v2h-2v1H5v-1H4z"
              : "M5 15h10v2h2v3h-1v1H5v-2H4v-2h1z"
          }
        />
        <g className="neko-cat-head">
          <path
            className="neko-cat-fur"
            d="M4 4h2v1h1v1h1v2h5V7h1V6h1V5h2v1h1v5h1v5h-1v1h-2v1H6v-1H4v-1H3v-5h1z"
          />
          <path
            className="neko-cat-detail"
            d="M5 6h1v1h1v2H5zm11 1h1v2h-2V8h1zM4 14h2v1H4zm12 0h2v1h-2z"
          />
          <path
            className="neko-cat-face"
            d="M6 11h3v3H6zm7 0h3v3h-3zm-3 3h2v1h-1v1h-1z"
          />
          <path className="neko-cat-eye-glint" d="M7 11h1v1H7zm7 0h1v1h-1z" />
          <path
            className="neko-cat-shut-eyes"
            d="M6 13h3v1H6zm7 0h3v1h-3zm-3 2h2v1h-2z"
          />
        </g>
        {pose !== "sleep" && (
          <>
            <path className="neko-cat-fur neko-paw neko-paw-back" d="M6 19h3v3H6z" />
            <path className="neko-cat-fur neko-paw neko-paw-front" d="M12 19h3v3h-3z" />
          </>
        )}
        {bow && <path className="neko-cat-detail" d="M4 8h2v1h2V8h2v3H8v-1H6v1H4z" />}
      </g>
      {pose === "confused" && (
        <path fill="currentColor" d="M19 4h4v1h1v3h-2v2h-2V7h2V6h-3zm1 7h2v2h-2z" />
      )}
      {pose === "happy" && (
        <path fill="currentColor" d="M19 5h2v1h1V5h2v3h-1v1h-1v1h-1V9h-1V8h-1z" />
      )}
      {pose === "sleep" && (
        <path
          className="neko-cat-prop"
          fill="currentColor"
          d="M19 2h5v1h-1v1h-1v1h2v1h-5V5h1V4h1V3h-2z"
        />
      )}
      {pose === "eat" && <path fill="currentColor" d="M0 18h5v1H4v2H1v-2H0z" />}
      {pose === "play" && (
        <path
          className="neko-cat-prop"
          fill="currentColor"
          d="M20 16h3v1h1v3h-1v1h-3v-1h-1v-3h1z"
        />
      )}
    </svg>
  );
}

const screenStats = [
  { stat: "happiness", label: "Happiness", glyph: "heart" },
  { stat: "fullness", label: "Fullness", glyph: "food" },
  { stat: "energy", label: "Energy", glyph: "sleep" }
] as const;

function DisplayStats({ pet }: { pet: Pet }) {
  return (
    <div className="neko-stats" role="group" aria-label="Pet stats">
      {screenStats.map(({ label, glyph, stat }) => (
        <span
          key={stat}
          className="neko-stat"
          role="img"
          aria-label={`${label}: ${pet[stat]} percent`}
          title={`${label}: ${pet[stat]}%`}
        >
          <NekoPixel glyph={glyph} />
          <NekoBar value={pet[stat]} segments={4} />
        </span>
      ))}
    </div>
  );
}

function PixelButtonSymbol({
  type,
  expanded
}: {
  type: "previous" | "select" | "next";
  expanded?: boolean;
}) {
  const symbol = {
    previous: "M7 4v5H6V8H5V7H4V6h1V5h1V4z",
    select: expanded ? "M4 6h5v1H4z" : "M6 4h1v2h2v1H7v2H6V7H4V6h2z",
    next: "M6 4v5h1V8h1V7h1V6H8V5H7V4z"
  }[type];
  return (
    <svg viewBox="0 0 13 13" shapeRendering="crispEdges" aria-hidden="true">
      <path
        className="neko-button-face"
        d="M5 1h3v1h2v2h1v1h1v3h-1v1h-1v2H8v1H5v-1H3V9H2V8H1V5h1V4h1V2h2z"
      />
      <path fill="currentColor" d={symbol} />
    </svg>
  );
}

const keyDirections: Readonly<Record<string, PetPosition>> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 }
};

export default memo(function NekoDevice({
  hidden,
  scale,
  abduction,
  suspendEscape = false
}: {
  hidden: boolean;
  scale: number;
  abduction?: NekoAbduction;
  suspendEscape?: boolean;
}) {
  const workspace = useRef<HTMLDivElement>(null);
  const device = useRef<HTMLElement>(null);
  const spriteButton = useRef<HTMLButtonElement>(null);
  const stopPickup = useRef<() => void>();
  const suppressClick = useRef(false);
  const [held, setHeld] = useState<PetPosition>();
  const [recall, setRecall] = useState<PetPosition>();
  const [roaming, setRoaming] = useState<PetPosition>();
  const abducted = Boolean(abduction);
  const panel = useRef<HTMLElement>(null);
  const togglePanel = useRef<HTMLButtonElement>(null);
  const bounds = useRef({
    workspace: { width: 0, height: 0 },
    device: { width: 0, height: 0 }
  });
  const [panelOpen, setPanelOpen] = useState(false);
  const [position, setPosition] = useState(restorePosition);
  const visiblePosition = useRef(position);
  const panelSide = useRef<PetPanelSide>();
  const [section, setSection] = useState<PetSection>("Care");
  const { pet, pose, act } = usePet(hidden);
  const dragging = useRef(false);
  const [travel, setTravel] = useState({ x: 0, y: 0 });

  const placePanel = useCallback((next: PetPosition) => {
    if (!panel.current) return;
    const placement = placePetPanel(
      next,
      bounds.current.workspace,
      bounds.current.device,
      panelSide.current
    );
    const { style, dataset } = panel.current;
    style.left = `${placement.x}px`;
    style.top = `${placement.y}px`;
    style.width = `${placement.width}px`;
    style.height = `${placement.height}px`;
    dataset.side = placement.side;
    panelSide.current = placement.side;
  }, []);

  useLayoutEffect(() => {
    const area = workspace.current;
    const pet = device.current;
    if (!area || !pet || hidden) return;
    if (!panelOpen) panelSide.current = undefined;
    const measure = () => {
      bounds.current = {
        workspace: { width: area.clientWidth, height: area.clientHeight },
        device: { width: pet.offsetWidth, height: pet.offsetHeight }
      };
      const x = Math.max(0, area.clientWidth - pet.offsetWidth);
      const y = Math.max(0, area.clientHeight - pet.offsetHeight);
      setTravel((previous) =>
        previous.x === x && previous.y === y ? previous : { x, y }
      );
      if (panelOpen) placePanel(visiblePosition.current);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(area);
    observer.observe(pet);
    return () => observer.disconnect();
  }, [hidden, panelOpen, placePanel]);

  useLayoutEffect(() => {
    if (abduction?.phase === "landed") {
      setRoaming((position) => (position ? abduction.destination : undefined));
    }
  }, [abduction]);

  useLayoutEffect(() => {
    if (hidden) {
      setRoaming(undefined);
      setRecall(undefined);
      setPanelOpen(false);
      setSection("Care");
    }
  }, [hidden]);

  const closePanel = () => {
    setPanelOpen(false);
    togglePanel.current?.focus();
  };

  const positionFromDrag = ({ x, y }: PetPosition) =>
    movePetPosition({ x: 0, y: 0 }, { x, y }, travel);

  const previewPosition = (next: PetPosition) => {
    visiblePosition.current = next;
    if (panelOpen) placePanel(next);
  };

  const savePosition = (next: PetPosition) => {
    previewPosition(next);
    setPosition(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Movement remains available for the current session.
    }
  };

  const moveWithKeys = (event: KeyboardEvent<HTMLElement>) => {
    if (event.target !== event.currentTarget || dragging.current || recall) return;
    if (event.key === "Home") {
      event.preventDefault();
      savePosition(defaultPetPosition);
      return;
    }
    const direction = keyDirections[event.key];
    if (!direction || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    const step = event.shiftKey ? 40 : 12;
    savePosition(
      movePetPosition(position, { x: step * direction.x, y: step * direction.y }, travel)
    );
  };

  useLayoutEffect(() => {
    if (hidden || abducted || suspendEscape) {
      stopPickup.current?.();
      setHeld(undefined);
      setRecall(undefined);
    }
  }, [hidden, abducted, suspendEscape]);

  useLayoutEffect(() => () => stopPickup.current?.(), []);

  const returnHome = useCallback(() => {
    setRoaming(undefined);
    setRecall(undefined);
  }, []);

  const toggleRoam = () => {
    if (abducted || suspendEscape || held || recall) return;
    const home = getNekoSpriteCenter(spriteButton.current);
    if (!home) return;
    if (roaming) setRecall(home);
    else setRoaming(home);
  };

  const pickUp = (event: PointerEvent<HTMLButtonElement>) => {
    if (!event.isPrimary || event.button !== 0 || abducted || suspendEscape || recall)
      return;
    const target = event.currentTarget;
    const center = getNekoSpriteCenter(target);
    if (!center) return;
    stopPickup.current?.();
    suppressClick.current = false;
    const id = event.pointerId;
    const startX = event.clientX;
    const startY = event.clientY;
    let moving = false;
    target.setPointerCapture(id);

    const move = (pointer: globalThis.PointerEvent) => {
      if (pointer.pointerId !== id) return;
      const dx = pointer.clientX - startX;
      const dy = pointer.clientY - startY;
      if (!moving && Math.hypot(dx, dy) < 6) return;
      if (!moving) {
        moving = true;
        suppressClick.current = true;
        if (!roaming) setRoaming(center);
      }
      setHeld({ x: center.x + dx, y: center.y + dy });
    };
    const release = (pointer: globalThis.PointerEvent) => {
      if (pointer.pointerId !== id) return;
      stopPickup.current?.();
      if (moving) setHeld(undefined);
    };
    stopPickup.current = () => {
      document.removeEventListener("pointermove", move, true);
      document.removeEventListener("pointerup", release, true);
      document.removeEventListener("pointercancel", release, true);
      target.removeEventListener("lostpointercapture", release);
      if (target.hasPointerCapture(id)) target.releasePointerCapture(id);
      stopPickup.current = undefined;
    };
    document.addEventListener("pointermove", move, true);
    document.addEventListener("pointerup", release, true);
    document.addEventListener("pointercancel", release, true);
    target.addEventListener("lostpointercapture", release);
  };

  const phase = abduction?.phase;
  const inBeam = phase === "lift" || phase === "abducted" || phase === "return";
  const away = Boolean(roaming) || inBeam;
  const showCameo =
    phase === "lift" ||
    phase === "return" ||
    (phase === "hover" && (hidden || Boolean(roaming))) ||
    (phase === "landed" && hidden);
  const bow = pet.equipped.includes("bow");
  const coat = pet.equipped.includes("inverted") ? "inverse" : undefined;
  const sprite = (expression: PetPose | "confused") => (
    <span className="neko-sprite" data-coat={coat}>
      <CatSprite pose={expression} bow={bow} />
    </span>
  );

  return (
    <>
      <div className="neko-workspace" ref={workspace} hidden={hidden}>
        <Rnd
          className="neko-drag-frame"
          bounds="parent"
          scale={scale}
          cancel="button"
          enableResizing={false}
          disableDragging={hidden || Boolean(recall)}
          position={{ x: position.x * travel.x, y: position.y * travel.y }}
          onDragStart={() => {
            dragging.current = true;
            device.current?.focus({ preventScroll: true });
          }}
          onDrag={(_event, point) => previewPosition(positionFromDrag(point))}
          onDragStop={(_event, point) => {
            dragging.current = false;
            savePosition(positionFromDrag(point));
          }}
        >
          <section
            id="neko-device"
            className="neko-device"
            data-shell={pet.equipped.includes("grid") ? "grid" : undefined}
            aria-label="Neko virtual pet device"
            ref={device}
            tabIndex={0}
            aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight Home"
            title="Drag to move. With the shell focused, use arrow keys or Home to reset."
            onKeyDown={moveWithKeys}
          >
            <DeviceSilhouette />
            <div className="neko-screen">
              <span className="neko-name">{pet.name}</span>
              <button
                className="neko-pet-button"
                type="button"
                ref={spriteButton}
                aria-label={`Pet ${pet.name}`}
                disabled={away && !held}
                onPointerDown={pickUp}
                onClick={(event) => {
                  if (!away && (!suppressClick.current || event.detail === 0))
                    act({ type: "pet" });
                }}
              >
                {away ? (
                  <span aria-hidden="true" className="neko-away">
                    AWAY
                  </span>
                ) : (
                  sprite(phase === "landed" ? "confused" : pose)
                )}
              </button>
              <DisplayStats pet={pet} />
            </div>
            <div className="neko-controls" role="group" aria-label="Companion navigation">
              <button
                type="button"
                aria-label="Previous companion section"
                onClick={() => {
                  setSection(
                    (entry) =>
                      petSections[
                        (petSections.indexOf(entry) + petSections.length - 1) %
                          petSections.length
                      ]
                  );
                  setPanelOpen(true);
                }}
              >
                <PixelButtonSymbol type="previous" />
              </button>
              <button
                type="button"
                aria-label={panelOpen ? "Fold in expansion" : "Open expansion"}
                title={panelOpen ? "Fold in expansion" : "Open expansion"}
                ref={togglePanel}
                aria-expanded={panelOpen}
                aria-controls="neko-companion-panel"
                onClick={() => setPanelOpen((open) => !open)}
              >
                <PixelButtonSymbol type="select" expanded={panelOpen} />
              </button>
              <button
                type="button"
                aria-label="Next companion section"
                onClick={() => {
                  setSection(
                    (entry) =>
                      petSections[(petSections.indexOf(entry) + 1) % petSections.length]
                  );
                  setPanelOpen(true);
                }}
              >
                <PixelButtonSymbol type="next" />
              </button>
            </div>
          </section>
        </Rnd>
        <NekoPanel
          open={panelOpen && !hidden}
          panel={panel}
          onClose={closePanel}
          pet={pet}
          section={section}
          onSection={setSection}
          onAction={act}
          exploring={Boolean(roaming)}
          onToggleRoam={toggleRoam}
          roamDisabled={Boolean(abduction || held || recall || suspendEscape)}
        />
      </div>
      {!hidden && !suspendEscape && roaming && (!phase || phase === "landed") && (
        <NekoRoaming
          scale={scale}
          name={pet.name}
          origin={roaming}
          held={held}
          recall={recall}
          onPointerDown={pickUp}
          onReturn={returnHome}
          onActivate={(event) => {
            if (!suppressClick.current || event.detail === 0) toggleRoam();
          }}
        >
          {sprite(phase === "landed" ? "confused" : "idle")}
        </NekoRoaming>
      )}
      {abduction && showCameo && (
        <NekoBeamSprite abduction={abduction} scale={scale}>
          {sprite(phase === "hover" || phase === "lift" ? pose : "confused")}
        </NekoBeamSprite>
      )}
    </>
  );
});
