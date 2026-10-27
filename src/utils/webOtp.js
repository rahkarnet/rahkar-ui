/**
 * webOtp — خواندن خودکار کد از پیامک با WebOTP API
 *
 * روی مرورگرهایی که پشتیبانی می‌کنند (عمدتاً کروم اندروید)، اگر کد را از
 * پیامک بخواند، کاربر اصلاً چیزی تایپ نمی‌کند — پیامک می‌آید و فرم خودش پر
 * می‌شود. این تنها راهی است که واقعاً صفر تایپ برای ورود پیامکی ممکن می‌کند؛
 * هیچ تکنیک دیگری (نه هوش خودِ کیبورد، نه کپی‌پیست) به این سرعت نمی‌رسد.
 *
 * پیامک باید طبق قرارداد WebOTP باشد: خط آخرش این شکل باشد («@دامنه #کد»)،
 * مثلاً متن پیامک این‌طور تمام شود: «کد ورود شما: ۱۲۳۴۵» و در خط بعد
 * «‎@rahkarnet.com #12345‎» (با علامت @ چسبیده به نام دامنه، بدون فاصله).
 *
 * دامنه باید همان دامنهٔ صفحه باشد. سمت بک‌اند پیامک باید همین قالب را رعایت
 * کند؛ اگر نکند یا مرورگر پشتیبانی نکند، این تابع بی‌سروصدا `null` برمی‌گرداند
 * و کاربر مثل همیشه دستی تایپ می‌کند — امن است که همیشه صدا زده شود.
 *
 * هم `attachOtpInput` (نگهبان وانیلا) و هم `OtpInput` (کامپوننت ری‌اکت) از
 * همین یک تابع استفاده می‌کنند.
 */

/* global navigator */
// پیکربندی eslint این پروژه محیط «browser» را روشن نمی‌کند (فقط window و
// document را صریح می‌شناسد؛ رجوع کنید به eslint-plugin/configs/recommended-with-formatting.js)،
// پس navigator باید همین‌طور دستی اعلام شود.

/**
 * @param {AbortSignal} signal برای لغو درخواست (وقتی فرم ارسال یا کامپوننت جدا می‌شود).
 * @return {Promise<string|null>} کد استخراج‌شده، یا null.
 */
export async function requestWebOtp( signal ) {
	if (
		typeof window === 'undefined' ||
		! ( 'OTPCredential' in window ) ||
		! navigator.credentials
	) {
		return null;
	}

	try {
		const credential = await navigator.credentials.get( {
			otp: { transport: [ 'sms' ] },
			signal,
		} );
		return credential && credential.code ? credential.code : null;
	} catch {
		// کاربر رد کرد، پیامک نرسید، یا مرورگر در میانهٔ راه لغو کرد — هیچ‌کدام
		// خطای واقعی نیست؛ کاربر همیشه می‌تواند دستی تایپ کند.
		return null;
	}
}
