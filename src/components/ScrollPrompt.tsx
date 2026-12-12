import React from 'react';
import { ArrowUp } from 'lucide-react';
import './ScrollPrompt.css';

interface ScrollPromptProps {
  /** 1 at scroll=0, fades cleanly to 0 as user starts scrolling */
  opacity: number;
  onClickScroll?: () => void;
}

export const ScrollPrompt: React.FC<ScrollPromptProps> = ({ opacity, onClickScroll }) => {
  if (opacity <= 0.01) return null;

  return (
    <div
      className="scroll-prompt-layer"
      style={{
        opacity,
        transform: `translateY(${(1 - opacity) * -18}px)`,
      }}
    >
      <button
        type="button"
        className="scroll-prompt-trigger"
        onClick={onClickScroll}
        aria-label="Scroll to continue"
      >
        <span className="scroll-prompt-arrow" aria-hidden="true">
          <ArrowUp size={18} strokeWidth={1.65} />
        </span>
        <span className="scroll-prompt-text">scroll</span>
      </button>
    </div>
  );
};
