import { useEffect, useRef, useState } from "react";
import { BracketButton } from "~/shell/AsciiUI";
import { gameCoins, type PetGame } from "./progress";

export const gameNames = {
  catch: "Catch treats",
  reaction: "Reaction timing",
  memory: "Memory match"
} as const;

function Match({ finish }: { finish: (score: number) => void }) {
  const [deck] = useState(() => {
    const cards = ["+", "+", "*", "*", "#", "#", "@", "@"];
    for (let index = cards.length - 1; index > 0; index--) {
      const next = Math.floor(Math.random() * (index + 1));
      [cards[next], cards[index]] = [cards[index], cards[next]];
    }
    return cards;
  });
  const [matched, setMatched] = useState<number[]>([]);
  const [shown, setShown] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <>
      <p>Find all four pairs. Attempts: {moves}</p>
      <div className="neko-memory">
        {deck.map((symbol, index) => {
          const visible = matched.includes(index) || shown.includes(index);
          return (
            <button
              key={index}
              type="button"
              aria-label={`Card ${index + 1}${visible ? `: ${symbol}` : ""}`}
              disabled={visible || shown.length === 2}
              onClick={() => {
                if (shown.length === 0) return setShown([index]);
                const first = shown[0];
                setMoves(moves + 1);
                if (deck[first] === symbol) {
                  const next = [...matched, first, index];
                  setMatched(next);
                  setShown([]);
                  if (next.length === deck.length) finish(moves + 1);
                } else {
                  setShown([first, index]);
                  timer.current = window.setTimeout(() => setShown([]), 750);
                }
              }}
            >
              {visible ? symbol : "?"}
            </button>
          );
        })}
      </div>
    </>
  );
}

function Reaction({ finish }: { finish: (score: number) => void }) {
  const [stage, setStage] = useState<"ready" | "wait" | "go" | "early">("ready");
  const timer = useRef<number>();
  const started = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <>
      <p>Press as soon as the signal says GO.</p>
      <BracketButton
        onClick={() => {
          if (stage === "go") {
            finish(Math.max(1, Math.round(performance.now() - started.current)));
          } else if (stage === "wait") {
            window.clearTimeout(timer.current);
            setStage("early");
          } else {
            setStage("wait");
            timer.current = window.setTimeout(
              () => {
                started.current = performance.now();
                setStage("go");
              },
              900 + Math.random() * 2200
            );
          }
        }}
      >
        {{ ready: "Start", wait: "Wait…", go: "GO!", early: "Too early · Retry" }[stage]}
      </BracketButton>
    </>
  );
}

function Catch({ finish }: { finish: (score: number) => void }) {
  const [basket, setBasket] = useState(2);
  const [frame, setFrame] = useState(() => ({
    lane: Math.floor(Math.random() * 5),
    row: 0,
    count: 0,
    score: 0
  }));
  const current = useRef(frame);
  const basketLane = useRef(basket);
  const onFinish = useRef(finish);
  onFinish.current = finish;

  useEffect(() => {
    const timer = window.setInterval(() => {
      const { lane, row, count, score } = current.current;
      if (row < 3) {
        current.current = { lane, row: row + 1, count, score };
      } else {
        const caught = score + Number(lane === basketLane.current);
        if (count === 9) {
          window.clearInterval(timer);
          onFinish.current(caught);
          return;
        }
        current.current = {
          lane: Math.floor(Math.random() * 5),
          row: 0,
          count: count + 1,
          score: caught
        };
      }
      setFrame(current.current);
    }, 325);
    return () => window.clearInterval(timer);
  }, []);

  const move = (lane: number) => {
    basketLane.current = Math.min(4, Math.max(0, lane));
    setBasket(basketLane.current);
  };

  return (
    <div
      onKeyDown={(event) => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        move(basket + (event.key === "ArrowRight" ? 1 : -1));
      }}
    >
      <p>
        Move the basket with the lane buttons or arrow keys. Caught: {frame.score}/10.
      </p>
      <pre className="neko-catch" aria-hidden="true">
        {Array.from({ length: 4 }, (_, row) =>
          Array.from({ length: 5 }, (_, lane) =>
            row === frame.row && lane === frame.lane ? " * " : " . "
          ).join("")
        )
          .concat(
            Array.from({ length: 5 }, (_, lane) =>
              lane === basket ? "[_]" : "   "
            ).join("")
          )
          .join("\n")}
      </pre>
      <div className="neko-game-lanes">
        {Array.from({ length: 5 }, (_, lane) => (
          <button
            type="button"
            key={lane}
            aria-label={`Move basket to lane ${lane + 1}`}
            aria-pressed={basket === lane}
            onClick={() => move(lane)}
          >
            {lane + 1}
          </button>
        ))}
      </div>
    </div>
  );
}

export function NekoGames({
  game,
  onReward
}: {
  game: PetGame;
  onReward: (game: PetGame, score: number) => void;
}) {
  const [round, setRound] = useState<"ready" | "playing" | "done">("ready");
  const [result, setResult] = useState("");
  const awarded = useRef(false);
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) setRound((stage) => (stage === "playing" ? "ready" : stage));
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const finish = (score: number) => {
    if (awarded.current) return;
    awarded.current = true;
    const performance =
      game === "catch"
        ? `${score}/10 caught`
        : game === "reaction"
          ? `${score} ms`
          : `${score} attempts`;
    setResult(`${performance} · +${gameCoins(game, score)} coins`);
    setRound("done");
    onReward(game, score);
  };

  if (round === "playing") {
    if (game === "catch") return <Catch finish={finish} />;
    if (game === "reaction") return <Reaction finish={finish} />;
    return <Match finish={finish} />;
  }

  return (
    <>
      <p role="status">{result}</p>
      <BracketButton
        onClick={() => {
          awarded.current = false;
          setRound("playing");
        }}
      >
        {round === "done" ? "Play again" : `Play ${gameNames[game]}`}
      </BracketButton>
    </>
  );
}
