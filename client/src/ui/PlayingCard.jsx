import { memo } from "react";
import { RED_SUITS } from "../../../shared/constants.js";

/**
 * PlayingCard — rebuild.
 * Face: cream card, dark ink, red for ♥♦. Back: deep-blue textured.
 * Sizes: "xs" | "sm" | "md" | "lg" via the `size` prop (CSS handles the rest).
 *
 * PERFORMANCE: wrapped in React.memo — seat stacks render up to 60 card backs
 * per broadcast, all with identical primitive props (back, size). Without memo,
 * every game_state re-rendered all of them.
 */
function PlayingCardInner({
  card,
  size = "md",
  back = false,
  selected = false,
  dimmed = false,
  className = "",
  style,
  ...handlers
}) {
  if (back) {
    return (
      <div className={`card back size-${size} ${className}`} style={style} {...handlers}>
        <div className="card-back-pattern" />
      </div>
    );
  }
  if (!card) {
    return <div className={`card empty size-${size} ${className}`} style={style} {...handlers} />;
  }
  const isRed = RED_SUITS.has(card.suit);
  if (card.isJoker) {
    return (
      <div className={`card joker size-${size} ${selected ? "selected" : ""} ${dimmed ? "dimmed" : ""} ${className}`} style={style} {...handlers}>
        <span className="joker-star">★</span>
        <span className="joker-word">JOKER</span>
      </div>
    );
  }
  return (
    <div
      className={`card face size-${size} ${isRed ? "red" : "black"} ${selected ? "selected" : ""} ${dimmed ? "dimmed" : ""} ${className}`}
      style={style}
      {...handlers}
    >
      <div className="corner top"><span className="v">{card.value}</span></div>
      <div className="pip">{card.suit}</div>
      <div className="corner bottom"><span className="v">{card.value}</span></div>
    </div>
  );
}

export const PlayingCard = memo(PlayingCardInner);
