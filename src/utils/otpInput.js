/**
 * attachOtpInput — نگهبان وانیلای ورودی کد یک‌بارمصرف
 *
 * صفحهٔ ورود پیامکی یک صفحهٔ پیش از احراز هویت است: مشتری فروشگاه آن را
 * می‌بیند، نه ادمین. طبق همان قاعده‌ای که `attachFormGuard` را به یک entry
 * مستقل و بدون وابستگی تبدیل کرد، این یکی هم نباید رانتایم وردپرس
 * (react، wp-components، حدود ۱٫۱۵ مگابایت) را به این صفحه بیاورد.
 *
 * روی مارک‌آپی کار می‌کند که PHP از قبل چاپ کرده — یک `.rk-otp` حاوی چند
 * `input.rk-otp__box`، هرکدام یک رقم:
 *
 *     <div class="rk-otp" dir="ltr">
 *       <input class="rk-otp__box" inputmode="numeric" maxlength="1"
 *              autocomplete="one-time-code" aria-label="رقم ۱ از ۵">
 *       <input class="rk-otp__box" inputmode="numeric" maxlength="1"
 *              autocomplete="off" aria-label="رقم ۲ از ۵">
 *       … به تعداد ارقام کد …
 *     </div>
 *
 * طول کد از تعداد همین جعبه‌ها خوانده می‌شود، نه از یک گزینهٔ جدا — یک منبع
 * حقیقت، تا مارک‌آپ و رفتار هیچ‌وقت از هم عقب نیفتند.
 *
 * منطق پیشروی/بازگشت/پخشِ پیست از `otpCore` می‌آید — همان چیزی که کامپوننت
 * ری‌اکت هم استفاده می‌کند، تا رفتار دو پیاده‌سازی هیچ‌وقت از هم جدا نیفتد.
 */

import {
	toChars,
	applyInput,
	applyBackspace,
	applyPaste,
	isComplete,
} from './otpCore.js';
import { requestWebOtp } from './webOtp.js';

const BOX_SELECTOR = '.rk-otp__box';

/**
 * نگهبان را به یک گروه OTP وصل می‌کند.
 *
 * @param {HTMLElement} container                عنصر `.rk-otp` — والد بلافصل جعبه‌ها.
 * @param {Object}      options                  تنظیمات.
 * @param {Function}    [options.onChange]       با رشتهٔ فعلی (ممکن است ناقص) صدا زده می‌شود.
 * @param {Function}    [options.onComplete]     فقط یک‌بار در لحظهٔ پرشدن کامل صدا زده می‌شود.
 * @param {boolean}     [options.autoSubmitForm] اگر true و داخل `<form>` باشد، هنگام تکمیل خودش را submit می‌کند.
 * @param {boolean}     [options.webOtp]         تلاش برای خواندن خودکار پیامک (پیش‌فرض روشن).
 * @return {Object} کنترل‌گر.
 */
export default function attachOtpInput( container, options = {} ) {
	const {
		onChange,
		onComplete,
		autoSubmitForm = false,
		webOtp = true,
	} = options;

	if ( ! container ) {
		throw new Error( 'otpInput: ظرف OTP داده نشده است.' );
	}

	const boxes = [ ...container.querySelectorAll( BOX_SELECTOR ) ];
	const length = boxes.length;

	if ( length === 0 ) {
		throw new Error(
			`otpInput: هیچ ${ BOX_SELECTOR } ای داخل ظرف پیدا نشد.`
		);
	}

	let chars = toChars( '', length );
	let wasComplete = false;
	let webOtpAbort = null;

	/** جعبه‌ها را با state فعلی هم‌تراز می‌کند — تنها مسیر نوشتن به DOM. */
	const render = () => {
		boxes.forEach( ( box, i ) => {
			if ( box.value !== chars[ i ] ) {
				box.value = chars[ i ];
			}
		} );
	};

	const focusBox = ( index ) => {
		const target = boxes[ Math.max( 0, Math.min( index, length - 1 ) ) ];
		target.focus();
		// جعبه‌ای که از قبل رقم داشت انتخاب می‌شود تا یک کلید بعدی جایگزینش
		// کند، نه اینکه کاربر مجبور شود اول Backspace بزند.
		target.select();
	};

	const commit = ( result ) => {
		chars = result.chars;
		render();
		focusBox( result.focusIndex );
		notify();
	};

	/**
	 * مثل commit، ولی برای وقتی که کل کد یک‌جا جایگزین می‌شود (پیست، WebOTP) —
	 * `wasComplete` را از نو صفر می‌کند تا اگر مقدار تازه هم کامل باشد،
	 * `onComplete` دوباره صدا زده شود، حتی اگر مقدار قبلی هم کامل بود (مثلاً
	 * پیامک دوم روی یک کد کامل‌ولی‌رد‌شده رسیده). برای تایپ تک‌رقمی و Backspace
	 * لازم نیست؛ آن‌ها طبیعتاً از حالت ناقص رد می‌شوند.
	 *
	 * @param {{chars: string[], focusIndex: number}} result خروجی applyPaste.
	 */
	const commitFresh = ( result ) => {
		wasComplete = false;
		commit( result );
	};

	function notify() {
		const value = chars.join( '' );

		if ( onChange ) {
			onChange( value );
		}

		const complete = isComplete( chars );

		if ( complete && ! wasComplete ) {
			wasComplete = true;

			if ( onComplete ) {
				onComplete( value, controller );
			}

			if ( autoSubmitForm ) {
				const form = container.closest( 'form' );
				if ( form ) {
					if ( form.requestSubmit ) {
						form.requestSubmit();
					} else {
						form.submit();
					}
				}
			}
		} else if ( ! complete ) {
			wasComplete = false;
		}
	}

	// ---------- رویدادها ----------

	const onInput = ( event ) => {
		const index = boxes.indexOf( event.target );
		commit( applyInput( chars, index, event.target.value ) );
	};

	const onKeyDown = ( event ) => {
		const index = boxes.indexOf( event.target );

		if ( event.key === 'Backspace' && ! event.target.value ) {
			// جعبه از قبل خالی بود؛ رفتار پیش‌فرض مرورگر کاری نمی‌کند، پس
			// خودمان به جعبهٔ قبلی می‌رویم و آن را پاک می‌کنیم.
			event.preventDefault();
			commit( applyBackspace( chars, index ) );
			return;
		}

		if ( event.key === 'ArrowLeft' ) {
			event.preventDefault();
			focusBox( index - 1 );
			return;
		}

		if ( event.key === 'ArrowRight' ) {
			event.preventDefault();
			focusBox( index + 1 );
			return;
		}

		if ( event.key === 'Home' ) {
			event.preventDefault();
			focusBox( 0 );
			return;
		}

		if ( event.key === 'End' ) {
			event.preventDefault();
			focusBox( length - 1 );
		}
	};

	const onPaste = ( event ) => {
		// به‌جای اعتماد به رفتار پیش‌فرض مرورگر برای پیست (که با maxlength=1
		// معمولاً فقط یک کاراکتر را نگه می‌دارد)، خودمان کل متن را می‌خوانیم
		// و پخش می‌کنیم.
		event.preventDefault();
		const text = ( event.clipboardData || window.clipboardData ).getData(
			'text'
		);
		commitFresh( applyPaste( chars, text ) );
	};

	const onFocus = ( event ) => event.target.select();

	boxes.forEach( ( box ) => {
		box.addEventListener( 'input', onInput );
		box.addEventListener( 'keydown', onKeyDown );
		box.addEventListener( 'paste', onPaste );
		box.addEventListener( 'focus', onFocus );
	} );

	// ---------- WebOTP: خواندن خودکار پیامک ----------

	if ( webOtp ) {
		const ac = new AbortController();
		webOtpAbort = ac;

		requestWebOtp( ac.signal ).then( ( code ) => {
			if ( code ) {
				commitFresh( applyPaste( chars, code ) );
			}
		} );

		// فرم که ارسال شود دیگر لازم نیست منتظر پیامک بمانیم؛ برخی مرورگرها
		// تا لغو نشدن این وعده هیچ‌وقت settle نمی‌شوند.
		const form = container.closest( 'form' );
		if ( form ) {
			form.addEventListener( 'submit', () => ac.abort(), {
				once: true,
			} );
		}
	}

	// ---------- کنترل‌گر عمومی ----------

	const controller = {
		/** @return {string} مقدار فعلی (ممکن است ناقص باشد). */
		getValue: () => chars.join( '' ),

		/**
		 * مقدار را برنامه‌ریزی‌شده تنظیم می‌کند (مثلاً کد تازه‌ای که با
		 * WebOTP دوم رسیده، یا پر کردن دوباره برای آزمایش).
		 *
		 * `wasComplete` را از نو صفر می‌کند — این یعنی اگر مقدار تازه هم کامل
		 * باشد، `onComplete` دوباره صدا زده می‌شود، حتی اگر مقدار قبلی هم
		 * کامل بود. منطقی است: `setValue` یعنی «این یک کد تازه است»، نه ادامهٔ
		 * همان کد قبلی — دقیقاً مثل `clear()` که همین کار را می‌کند.
		 *
		 * @param {string} value مقدار تازه.
		 */
		setValue: ( value ) => {
			const result = applyPaste( toChars( '', length ), value );
			chars = result.chars;
			wasComplete = false;
			render();
			notify();
		},

		/** فرم را برای تلاش دوباره پاک می‌کند و فوکوس را به جعبهٔ اول می‌برد. */
		clear: () => {
			chars = toChars( '', length );
			wasComplete = false;
			render();
			focusBox( 0 );
			notify();
		},

		/**
		 * واکنش لمسی «کد اشتباه بود» — لرزش کوتاه روی کل گروه. صدا بزنید و
		 * خودتان هم `clear()` را صدا بزنید تا کاربر بتواند دوباره تایپ کند.
		 */
		shake: () => {
			container.classList.remove( 'rk-otp--shake' );
			// void برای ریست‌شدن انیمیشن حتی اگر پشت‌سرهم دوبار صدا زده شود
			void container.offsetWidth;
			container.classList.add( 'rk-otp--shake' );
		},

		/** @param {number} [index] جعبه‌ای که باید فوکوس بگیرد؛ پیش‌فرض اولین جعبهٔ خالی. */
		focus: ( index ) => {
			if ( typeof index === 'number' ) {
				focusBox( index );
				return;
			}
			const firstEmpty = chars.findIndex( ( c ) => ! c );
			focusBox( firstEmpty === -1 ? 0 : firstEmpty );
		},

		/** شنونده‌ها را برمی‌دارد و درخواست WebOTP در جریان را لغو می‌کند. */
		detach: () => {
			boxes.forEach( ( box ) => {
				box.removeEventListener( 'input', onInput );
				box.removeEventListener( 'keydown', onKeyDown );
				box.removeEventListener( 'paste', onPaste );
				box.removeEventListener( 'focus', onFocus );
			} );
			if ( webOtpAbort ) {
				webOtpAbort.abort();
			}
		},
	};

	render();

	return controller;
}
