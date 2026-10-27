/**
 * قراردادهای داخلی لایهٔ بیلدر.
 *
 * دو زمینه (context) دارد و هر دو داخلی‌اند — هیچ‌کدام از پکیج بیرون نمی‌روند:
 *
 *   `BuilderContext`      — رجیستری ناحیه‌ها. `SortableZone` خودش را در آن
 *                            ثبت می‌کند و `DragDropProvider` سرِ رویدادهای
 *                            درگ از روی همان می‌فهمد چه چیزی کجاست.
 *   `SortableItemContext` — پراپ‌های دستگیرهٔ درگ. `BuilderItem` آن را
 *                            می‌خواند بی‌آنکه لازم باشد مصرف‌کننده چیزی را
 *                            دستی پاس بدهد.
 *
 * چرا رجیستری به‌جای گرفتن یک پراپ `zones` از مصرف‌کننده: آن‌وقت ناحیه‌ها دو
 * جا اعلام می‌شدند — یک‌بار در پراپ و یک‌بار در JSX — و از هم جدا افتادنشان
 * هیچ خطایی نمی‌داد.
 */

import { createContext, useContext } from '@wordpress/element';

export const BuilderContext = createContext( null );

export const SortableItemContext = createContext( null );

/**
 * سطری که ناحیه داخلش نشسته.
 *
 * فقط یک چیز از آن می‌خواهیم: نام سطر، تا نام ناحیه یکتا شود. «وسط» به‌تنهایی
 * در بومی که دو سطر دارد، دو معنا دارد — و در منوی «انتقال به» دو گزینهٔ
 * هم‌نام یعنی کاربر کیبورد نمی‌فهمد کدام کدام است.
 *
 * چرا context و نه یک پراپ روی `SortableZone`: پراپ را می‌شود فراموش کرد و
 * نتیجهٔ فراموش‌کردنش منویی است که کار می‌کند ولی خوانده نمی‌شود — همان
 * خرابیِ بی‌صدایی که در این پکیج دنبالش نمی‌رویم.
 */
export const BuilderRowContext = createContext( null );

/** بدون دستگیره — وقتی `BuilderItem` بیرون از یک ناحیهٔ مرتب‌شونده رندر شود. */
const NO_HANDLE = {
	handleProps: null,
	isDragging: false,
	hasHandle: false,
	zone: null,
	index: -1,
	item: null,
};

/** بدون گزینهٔ انتقال. */
const NO_TARGETS = [];

/**
 * @return {Object|null} رجیستری ناحیه‌ها، یا null اگر بیرون از Provider باشیم.
 */
export function useBuilderContext() {
	return useContext( BuilderContext );
}

/**
 * پراپ‌های دستگیرهٔ درگ برای آیتم جاری.
 *
 * بیرون از `SortableItem` هم صدا زدنش بی‌خطر است: مقدارِ «دستگیره‌ای نیست»
 * برمی‌گردد، پس `BuilderItem` در پالت ایستا یا صفحهٔ نمایشی هم رندر می‌شود.
 *
 * @return {Object} `{ handleProps, isDragging, hasHandle }`
 */
export function useDragHandle() {
	return useContext( SortableItemContext ) || NO_HANDLE;
}

/**
 * گزینه‌های «انتقال» برای آیتم جاری — به شکل `items` در `DropdownMenu`.
 *
 * این راه دومِ جابه‌جایی است و اختیاری نیست. کشیدن با کلید جهت، داخل یک
 * ناحیه کار می‌کند ولی رفتن به ناحیهٔ دیگر با همان کلیدها لغزنده است — حتی
 * در dnd-kit. بدون این منو، کاربری که با کیبورد کار می‌کند اصلاً نمی‌تواند
 * ویجتی را از یک ناحیه به ناحیهٔ دیگر ببرد.
 *
 * بیرون از بوم صدا زدنش بی‌خطر است: آرایهٔ خالی برمی‌گردد.
 *
 * @return {Array} گزینه‌های منو.
 */
export function useMoveMenu() {
	const builder = useContext( BuilderContext );
	const current = useContext( SortableItemContext );

	if ( ! builder?.getMoveTargets || ! current?.zone ) {
		return NO_TARGETS;
	}

	return builder.getMoveTargets( {
		zone: current.zone,
		index: current.index,
		item: current.item,
	} );
}
