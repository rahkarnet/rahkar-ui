/**
 * هستهٔ تصمیم رهاکردن — بدون ری‌اکت، بدون DOM.
 *
 * همان جدایی‌ای که `otpCore.js` از `otpInput.js` دارد: سخت‌ترین بخش منطق
 * جایی بماند که بشود مستقیم آزمودش. `DragDropProvider` بعد از این فقط یک
 * پوسته است — رویداد dnd-kit را می‌گیرد، این تابع را صدا می‌زند، و نتیجه را
 * به callback مصرف‌کننده می‌دهد.
 *
 * تمام قاعده‌های «این رهاکردن معتبر است یا نه» اینجاست و هیچ‌جای دیگر:
 *
 *   - ناحیه‌های ناهم‌گروه آیتم هم را نمی‌پذیرند
 *   - پالت (`clone`) مبدأ است نه مقصد
 *   - کشیدن از پالت یعنی افزودن، نه جابه‌جایی
 *   - رها شدن بیرون از هر ناحیه یعنی حذف
 *   - رها شدن سر جای خودش یعنی هیچ
 *   - و در آخر، `canDrop` مصرف‌کننده حق وتو دارد
 */

import { dndId } from './utils';

export const DROP_NONE = 'none';
export const DROP_MOVE = 'move';
export const DROP_ADD = 'add';
export const DROP_REMOVE = 'remove';

/**
 * نمایهٔ «شناسهٔ درگ → جای آیتم».
 *
 * کلید تکراری داخل یک ناحیه همین‌جا گرفته می‌شود. اگر دو آیتم یک کلید
 * داشته باشند شناسه‌شان یکی می‌شود و dnd-kit بی‌هیچ خطایی همیشه سراغ اولی
 * می‌رود — یعنی آیتم دوم اصلاً جابه‌جا نمی‌شود و هیچ نشانه‌ای هم از کار
 * نیفتادنش نیست.
 *
 * @param {Iterable} zones  ناحیه‌ها: `{ id, items, group, clone, label }`.
 * @param {Function} [warn] گزارش کلید تکراری.
 * @return {Map} نمایه.
 */
export function indexZones( zones, warn ) {
	const map = new Map();

	for ( const zone of zones ) {
		zone.items.forEach( ( item, index ) => {
			const id = dndId( zone.id, item.key );

			if ( map.has( id ) ) {
				warn?.(
					`کلید تکراری «${ item.key }» در ناحیهٔ «${ zone.id }». کلید باید داخل ناحیه‌اش یکتا باشد.`
				);
				return;
			}

			map.set( id, {
				id,
				item,
				index,
				zoneId: zone.id,
				zone,
				total: zone.items.length,
			} );
		} );
	}

	return map;
}

/**
 * هدف رهاکردن را از روی شناسهٔ `over` پیدا می‌کند.
 *
 * `overId` دو چیز می‌تواند باشد: شناسهٔ یک آیتم (روی آیتم دیگری هستیم) یا
 * شناسهٔ خود ناحیه (روی فضای خالی ناحیه‌ایم). اولی جایگاه دقیق می‌دهد،
 * دومی یعنی «ته همین ناحیه».
 *
 * @param {string|null} overId شناسهٔ هدف.
 * @param {Map}         index  نمایهٔ ساخته‌شده با `indexZones`.
 * @param {Map}         byId   نگاشت شناسهٔ ناحیه به تعریفش.
 * @return {Object|null} `{ zoneId, zone, index }` یا null.
 */
export function resolveTarget( overId, index, byId ) {
	if ( ! overId ) {
		return null;
	}

	const overItem = index.get( overId );
	if ( overItem ) {
		return {
			zoneId: overItem.zoneId,
			zone: overItem.zone,
			index: overItem.index,
		};
	}

	const zone = byId.get( overId );
	if ( zone ) {
		return { zoneId: zone.id, zone, index: zone.items.length };
	}

	return null;
}

/**
 * تصمیم نهایی برای یک رهاکردن.
 *
 * @param {Object}      options           ورودی.
 * @param {Iterable}    options.zones     ناحیه‌های ثبت‌شده.
 * @param {string}      options.activeId  شناسهٔ آیتمی که کشیده شده.
 * @param {string|null} options.overId    شناسهٔ چیزی که رویش رها شده.
 * @param {Function}    [options.canDrop] وتوی مصرف‌کننده.
 * @param {Function}    [options.warn]    گزارش خطای ساختاری.
 * @return {Object} `{ type, item, from, to, reason }`
 */
export function resolveDrop( { zones, activeId, overId, canDrop, warn } ) {
	const list = Array.from( zones );
	const byId = new Map( list.map( ( zone ) => [ zone.id, zone ] ) );
	const index = indexZones( list, warn );

	const source = index.get( activeId );

	if ( ! source ) {
		return { type: DROP_NONE, reason: 'unknown-source' };
	}

	const item = source.item;
	const from = { zone: source.zoneId, index: source.index };
	const target = resolveTarget( overId, index, byId );

	if ( ! target ) {
		return { type: DROP_REMOVE, item, from, reason: 'outside' };
	}

	if ( target.zone.group !== source.zone.group ) {
		return { type: DROP_NONE, item, from, reason: 'group-mismatch' };
	}

	if ( target.zone.clone ) {
		return { type: DROP_NONE, item, from, reason: 'target-is-palette' };
	}

	const to = { zone: target.zoneId, index: target.index };

	if ( canDrop && ! canDrop( { item, from, to } ) ) {
		return { type: DROP_NONE, item, from, to, reason: 'vetoed' };
	}

	if ( source.zone.clone ) {
		return { type: DROP_ADD, item, from, to };
	}

	if ( from.zone === to.zone && from.index === to.index ) {
		return { type: DROP_NONE, item, from, to, reason: 'unchanged' };
	}

	return { type: DROP_MOVE, item, from, to };
}
