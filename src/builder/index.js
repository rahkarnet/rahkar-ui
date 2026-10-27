/**
 * rahkar-ui/builder — لایهٔ بوم ویرایش
 *
 * باندل جدا از `index`، و این جدایی عمدی است. `@dnd-kit` حدود ۴۰ کیلوبایت
 * است؛ اگر داخل باندل اصلی می‌رفت، هر پلاگینی که فقط یک صفحهٔ تنظیمات دارد
 * باید برای قابلیتی هزینه می‌داد که هرگز صدا نمی‌زند.
 *
 * روی `window.rahkarUI.builder` می‌نشیند و به `rahkar-ui` وابسته است — هم در
 * webpack (external) و هم در `build/builder.asset.php`. دومی است که ترتیب
 * لود را در وردپرس تضمین می‌کند.
 *
 * نقشهٔ راه و تصمیم‌های معماری: `BUILDER.md`.
 */

import './builder.css';

/* هستهٔ درگ‌ودراپ */
export { default as DragDropProvider } from './components/DragDropProvider';
export { default as SortableZone } from './components/SortableZone';
export { default as SortableItem } from './components/SortableItem';
export { default as BuilderItem } from './components/BuilderItem';

/* پوستهٔ بوم */
export { default as BuilderRow } from './components/BuilderRow';
export { default as BuilderLayout } from './components/BuilderLayout';
export { default as SaveBar } from './components/SaveBar';
export { default as ItemPicker } from './components/ItemPicker';

/* فرم‌های تکرارشونده */
export { default as Repeater } from './components/Repeater';

export { dndId, moveWithin, insertAt, removeAt } from './utils';
export { useDragHandle, useMoveMenu } from './context';
