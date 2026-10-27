/**
 * ابزارهای مشترک لایهٔ بیلدر.
 */

/** جداکنندهٔ شناسهٔ ناحیه از کلید آیتم در شناسهٔ درگ. */
const SEPARATOR = '::';

/**
 * شناسهٔ یکتای یک آیتم برای dnd-kit.
 *
 * dnd-kit تمام آیتم‌های یک `DndContext` را در یک فضای نام می‌بیند، پس کلید
 * آیتم به‌تنهایی کافی نیست: همان ویجت می‌تواند هم‌زمان در دو ناحیه باشد —
 * چیزی که سربرگ‌ساز صریحاً اجازه‌اش را می‌دهد. پس شناسه با نام ناحیه ترکیب
 * می‌شود.
 *
 * لازمهٔ این کار: کلید آیتم باید **داخل ناحیهٔ خودش** یکتا باشد. اگر نباشد،
 * دو آیتم یک شناسه می‌گیرند و dnd-kit بی‌هیچ خطایی سراغ اولی می‌رود —
 * `DragDropProvider` در حالت توسعه برای همین هشدار می‌دهد.
 *
 * @param {string} zoneId شناسهٔ ناحیه.
 * @param {string} key    کلید آیتم.
 * @return {string} شناسهٔ ترکیبی.
 */
export function dndId( zoneId, key ) {
	return `${ zoneId }${ SEPARATOR }${ key }`;
}

/**
 * آیا این رشته می‌تواند شناسهٔ ناحیه باشد.
 *
 * شناسهٔ ناحیه نباید جداکننده داشته باشد، وگرنه از شناسهٔ یک آیتم قابل
 * تشخیص نیست و هدفِ رهاکردن اشتباه حساب می‌شود.
 *
 * @param {string} zoneId شناسهٔ ناحیه.
 * @return {boolean} درست اگر معتبر باشد.
 */
export function isValidZoneId( zoneId ) {
	return 'string' === typeof zoneId && ! zoneId.includes( SEPARATOR );
}

/**
 * جابه‌جایی داخل یک آرایه — همان معنایی که `to.index` در `onMove` دارد وقتی
 * مبدأ و مقصد یک ناحیه‌اند: `toIndex` جایگاه **نهایی** آیتم است.
 *
 * @param {Array}  items     آرایهٔ اصلی (دست‌نخورده می‌ماند).
 * @param {number} fromIndex جایگاه فعلی.
 * @param {number} toIndex   جایگاه نهایی.
 * @return {Array} آرایهٔ تازه.
 */
export function moveWithin( items, fromIndex, toIndex ) {
	const next = items.slice();
	const [ moved ] = next.splice( fromIndex, 1 );
	next.splice( toIndex, 0, moved );
	return next;
}

/**
 * درج در ناحیهٔ مقصد — برای جابه‌جایی بین دو ناحیه و برای افزودن از پالت.
 * `toIndex` یعنی «پیش از آیتمی که اکنون در این جایگاه است».
 *
 * @param {Array}  items   آرایهٔ مقصد (دست‌نخورده می‌ماند).
 * @param {*}      item    آیتمی که درج می‌شود.
 * @param {number} toIndex جایگاه درج.
 * @return {Array} آرایهٔ تازه.
 */
export function insertAt( items, item, toIndex ) {
	const next = items.slice();
	next.splice( toIndex, 0, item );
	return next;
}

/**
 * برداشتن از ناحیهٔ مبدأ.
 *
 * @param {Array}  items     آرایهٔ مبدأ (دست‌نخورده می‌ماند).
 * @param {number} fromIndex جایگاه آیتم.
 * @return {Array} آرایهٔ تازه.
 */
export function removeAt( items, fromIndex ) {
	const next = items.slice();
	next.splice( fromIndex, 1 );
	return next;
}
