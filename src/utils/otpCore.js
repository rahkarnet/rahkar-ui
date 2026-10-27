/**
 * otpCore — منطق خالص چیدمان جعبه‌های کد یک‌بارمصرف
 *
 * هم کامپوننت ری‌اکت (`OtpInput`) و هم نگهبان وانیلای DOM (`attachOtpInput`)
 * از همین توابع استفاده می‌کنند تا رفتار — پیشروی خودکار، بازگشت با
 * Backspace، پخش کد پیست‌شده — در هر دو پیاده‌سازی دقیقاً یکی باشد؛ به‌جای
 * اینکه دوبار نوشته شود و کم‌کم از هم فاصله بگیرند.
 *
 * هیچ‌کدام state نگه نمی‌دارند؛ فقط state فعلی را می‌گیرند و state بعدی را
 * برمی‌گردانند. مصرف‌کننده (ری‌اکت یا DOM خام) مسئول نوشتن نتیجه به رابط
 * کاربری و انتقال فوکوس است.
 */

import { extractDigits } from './otpDigits.js';

/**
 * رشتهٔ مقدار را به آرایه‌ای با طول ثابت می‌شکند.
 *
 * @param {string} value  مقدار فعلی (رشتهٔ رقمی، ممکن است کوتاه‌تر از length باشد).
 * @param {number} length تعداد جعبه‌ها.
 * @return {string[]} آرایه‌ای به‌طول length؛ خانه‌های خالی رشتهٔ خالی‌اند.
 */
export function toChars( value, length ) {
	const digits = extractDigits( value, length ).split( '' );
	return Array.from( { length }, ( _, i ) => digits[ i ] || '' );
}

/**
 * کاربر در جعبهٔ `index` چیزی تایپ کرده یا رویداد ورودی خورده — می‌تواند یک
 * رقم باشد، یا (پرشدن خودکار سیستم‌عامل روی یک جعبه) چند رقم با هم.
 *
 * عمداً به‌جای «دیف کردن مقدار قبلی و جدید»، مقدار *نهاییِ* جعبه بعد از
 * رویداد را می‌گیرد — این‌طور مستقل از اینکه امکان انتخاب‌همه یا جایگزینی
 * بوده یا نه، درست کار می‌کند.
 *
 * @param {string[]} chars وضعیت فعلی.
 * @param {number}   index جعبه‌ای که رویداد در آن افتاده.
 * @param {string}   raw   مقدار خامِ همان جعبه بعد از رویداد.
 * @return {{chars: string[], focusIndex: number}} وضعیت تازه و جعبهٔ بعدی برای فوکوس.
 */
export function applyInput( chars, index, raw ) {
	const length = chars.length;
	const digits = extractDigits( raw );
	const next = [ ...chars ];

	if ( digits.length === 0 ) {
		// چیزی غیرعددی تایپ یا پاک شده؛ جعبه خالی می‌ماند و فوکوس جا به‌جا نمی‌شود.
		next[ index ] = '';
		return { chars: next, focusIndex: index };
	}

	if ( digits.length === 1 ) {
		next[ index ] = digits;
		return { chars: next, focusIndex: Math.min( index + 1, length - 1 ) };
	}

	// چند رقم با هم رسیده (پیست، یا پرشدن خودکار موبایل روی یک جعبه):
	// از همین جعبه به بعد پخش می‌شود، نه اینکه در یک جعبه فشرده بماند.
	let cursor = index;
	for ( const digit of digits ) {
		if ( cursor >= length ) {
			break;
		}
		next[ cursor ] = digit;
		cursor++;
	}

	return { chars: next, focusIndex: Math.min( cursor, length - 1 ) };
}

/**
 * پیست روی خودِ گروه (نه یک جعبهٔ خاص) — همیشه از جعبهٔ صفر پخش می‌شود، چون
 * معمولاً کاربر کل کد را پیست می‌کند، نه ادامهٔ چیزی که از قبل تایپ کرده.
 *
 * @param {string[]} chars وضعیت فعلی.
 * @param {string}   text  متن پیست‌شده (خام؛ می‌تواند شامل فاصله یا متن اطراف باشد).
 * @return {{chars: string[], focusIndex: number}} وضعیت تازه.
 */
export function applyPaste( chars, text ) {
	return applyInput( chars, 0, text );
}

/**
 * Backspace در جعبهٔ `index` زده شده.
 *
 * اگر جعبه پر بود فقط پاک می‌شود و فوکوس همان‌جا می‌ماند — رفتاری که کاربر از
 * یک فیلد متنی معمولی انتظار دارد. اگر از قبل خالی بود، جعبهٔ قبلی هم پاک
 * می‌شود و فوکوس به آن می‌رود؛ وگرنه Backspace روی جعبهٔ خالی هیچ کاری نمی‌کرد
 * و کاربر مجبور بود با فلش دستی عقب برود.
 *
 * @param {string[]} chars وضعیت فعلی.
 * @param {number}   index جعبه‌ای که Backspace در آن زده شده.
 * @return {{chars: string[], focusIndex: number}} وضعیت تازه.
 */
export function applyBackspace( chars, index ) {
	const next = [ ...chars ];

	if ( chars[ index ] ) {
		next[ index ] = '';
		return { chars: next, focusIndex: index };
	}

	const prev = Math.max( index - 1, 0 );
	next[ prev ] = '';
	return { chars: next, focusIndex: prev };
}

/**
 * @param {string[]} chars وضعیت فعلی.
 * @return {boolean} آیا همهٔ جعبه‌ها پر است.
 */
export function isComplete( chars ) {
	return chars.length > 0 && chars.every( ( c ) => c !== '' );
}
