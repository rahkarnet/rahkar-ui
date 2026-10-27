/**
 * otpDigits — نگاشت ارقام فارسی/عربی به لاتین
 *
 * کیبورد فارسی روی گوشی و دسکتاپ معمولاً رقم فارسی (۰-۹) تولید می‌کند، و
 * برخی اپ‌های پیامک هنگام کپی، رقم عربی (٠-٩) می‌دهند. کد یک‌بارمصرف باید با
 * هر سه دسته بدون اصطکاک کار کند — کاربر نباید بفهمد صفحه‌کلیدش «اشتباه» بوده.
 *
 * خروجی همیشه رقم لاتین است، هم‌سو با بقیهٔ دادهٔ عددی این دیزاین سیستم
 * (جهت LTR در NumberField، و کلاس‌های `__mono` که همین قاعده را دارند).
 */

const PERSIAN = '۰۱۲۳۴۵۶۷۸۹';
const ARABIC = '٠١٢٣٤٥٦٧٨٩';

/**
 * هر رقم فارسی یا عربی را به معادل لاتینش تبدیل می‌کند؛ بقیهٔ کاراکترها
 * دست‌نخورده می‌مانند.
 *
 * @param {string} input متن ورودی.
 * @return {string} همان متن با ارقام لاتین.
 */
export function normalizeDigits( input ) {
	return String( input ?? '' ).replace( /[۰-۹٠-٩]/g, ( ch ) => {
		const p = PERSIAN.indexOf( ch );
		return String( p !== -1 ? p : ARABIC.indexOf( ch ) );
	} );
}

/**
 * فقط ارقام (بعد از نگاشت فارسی/عربی) را نگه می‌دارد.
 *
 * برای پاک کردن فاصله، خط‌تیره، و پیشوند متنی‌ای که برخی سرویس‌های پیامک به
 * کد اضافه می‌کنند (مثل «کد شما: ۱۲۳۴۵» یا فرمت WebOTP با پیشوند دامنه).
 *
 * @param {string} input       متن خام.
 * @param {number} [maxLength] اگر بدهید، خروجی به همین طول کوتاه می‌شود.
 * @return {string} فقط ارقام لاتین.
 */
export function extractDigits( input, maxLength ) {
	const digits = normalizeDigits( input ).replace( /\D/g, '' );
	return typeof maxLength === 'number'
		? digits.slice( 0, maxLength )
		: digits;
}
