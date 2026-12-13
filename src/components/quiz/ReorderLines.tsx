import { Reorder } from 'framer-motion';
import { useEffect, useState } from 'react';
import type { Quiz } from '../../../content/types';
import { highlightLine } from '../../lib/highlight';
import type { KindProps } from './QuizCard';

type Q = Extract<Quiz, { kind: 'order' }>;
interface Item { id: number; text: string }

function shuffle(lines: string[]): Item[] {
  const items = lines.map((text, id) => ({ id, text }));
  for (let tries = 0; tries < 10; tries++) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    if (items.some((it, k) => it.id !== k)) break;
  }
  return items;
}

export function ReorderLines({ quiz, checked, onChange }: KindProps<Q>) {
  const [items, setItems] = useState(() => shuffle(quiz.lines));
  const isRight = (list: Item[]) => list.every((it, k) => it.text === quiz.lines[k]);
  useEffect(() => { onChange(isRight(items)); }, [items]);

  const move = (k: number, d: number) => {
    const j = k + d;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[k], next[j]] = [next[j], next[k]];
    setItems(next);
  };

  return (
    <Reorder.Group axis="y" values={items} onReorder={checked ? () => {} : setItems} className="order">
      {items.map((it, k) => (
        <Reorder.Item
          key={it.id}
          value={it}
          dragListener={!checked}
          className={`order-item ${checked ? (it.text === quiz.lines[k] ? 'right' : 'wrong') : ''}`}
          whileDrag={{ scale: 1.02 }}
        >
          <span className="grip">⋮⋮</span>
          <code className="order-code">{highlightLine(it.text)}</code>
          {!checked && (
            <span className="order-btns">
              <button onClick={() => move(k, -1)} disabled={k === 0}>↑</button>
              <button onClick={() => move(k, 1)} disabled={k === items.length - 1}>↓</button>
            </span>
          )}
        </Reorder.Item>
      ))}
    </Reorder.Group>
  );
}
