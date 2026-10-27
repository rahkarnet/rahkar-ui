/**
 * اعلان‌های صفحه‌خوان — فارسی.
 *
 * dnd-kit اعلان‌های پیش‌فرض دارد ولی همه انگلیسی‌اند و ساختار جمله‌شان هم
 * فرض می‌کند آیتم فقط جابه‌جا می‌شود، نه اینکه بین چند ناحیهٔ نام‌دار می‌رود.
 * برای کاربر صفحه‌خوانِ سربرگ‌ساز، «جایگاه ۲ از ۴» بی‌معنی است اگر نگوییم در
 * کدام ناحیه.
 *
 * اینجا فقط متن‌ها ساخته می‌شوند؛ اینکه آیتم و ناحیه چه نامی دارند را
 * `DragDropProvider` از رجیستری می‌خواند و به این توابع می‌دهد.
 */

/** راهنمای آغازین که هنگام فوکوس روی دستگیره خوانده می‌شود. */
export const SCREEN_READER_INSTRUCTIONS = {
	draggable: `برای برداشتن آیتم، کلید فاصله یا Enter را بزنید.
		در حال جابه‌جایی، با کلیدهای جهت آن را حرکت دهید.
		دوباره کلید فاصله را بزنید تا در جای تازه رها شود، یا Esc را بزنید تا لغو شود.
		برای جابه‌جایی بین ناحیه‌ها، به‌جای کلید جهت می‌توانید از گزینهٔ «انتقال به» در منوی آیتم استفاده کنید.`,
};

/**
 * ساخت اعلان‌ها روی یک تابع نام‌دهی.
 *
 * @param {Function} describe تابعی که شناسهٔ درگ را به
 *                            `{ label, zoneLabel, index, total }` تبدیل می‌کند.
 * @return {Object} شیء announcements برای dnd-kit.
 */
export function createAnnouncements( describe ) {
	const place = ( info ) => {
		if ( ! info ) {
			return '';
		}
		const where = info.zoneLabel ? ` در ناحیهٔ ${ info.zoneLabel }` : '';
		return `${ info.label }${ where }، جایگاه ${ info.index + 1 } از ${
			info.total
		}`;
	};

	return {
		onDragStart( { active } ) {
			const info = describe( active.id );
			return info ? `${ place( info ) } برداشته شد.` : 'آیتم برداشته شد.';
		},

		onDragOver( { active, over } ) {
			const from = describe( active?.id );

			if ( ! from ) {
				return '';
			}

			const target = describe( over?.id );

			if ( ! target ) {
				return `${ from.label } بیرون از هر ناحیه است.`;
			}
			return `${ from.label } روی ${ place( target ) } است.`;
		},

		onDragEnd( { active, over } ) {
			const from = describe( active?.id );

			if ( ! from ) {
				return '';
			}

			const target = describe( over?.id );

			if ( ! target ) {
				return `${ from.label } رها شد بی‌آنکه جابه‌جا شود.`;
			}
			return `${ from.label } در ${ place( target ) } رها شد.`;
		},

		onDragCancel( { active } ) {
			const info = describe( active?.id );
			return info
				? `جابه‌جایی ${ info.label } لغو شد و به جای اولش برگشت.`
				: 'جابه‌جایی لغو شد.';
		},
	};
}
