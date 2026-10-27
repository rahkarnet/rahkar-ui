/**
 * OtpInput — ورود کد یک‌بارمصرف
 *
 * هیچ پایه‌ای در ‎@wordpress/components‎ ندارد (چیزی شبیه این آنجا نیست)، پس
 * کاملاً از صفر است — مثل Table یا Toolbar.
 *
 * منطق پیشروی/بازگشت/پیست از `otpCore` می‌آید، همان جایی که نگهبان وانیلای
 * `attachOtpInput` هم از آن استفاده می‌کند — تا رفتار دو پیاده‌سازی هیچ‌وقت از
 * هم جدا نیفتد. اگر صفحهٔ ورود پیامکی کاملاً سمت سرور رندر می‌شود (بدون
 * React)، از آن نگهبان استفاده کنید، نه از این کامپوننت — جزئیاتش در README.
 *
 * کاملاً کنترل‌شده است (`value`/`onChange`، مثل TextField)؛ متد امری
 * (ref) ندارد چون برای «پاک کردن» یا «فوکوس اول» کافی است `onChange('')`
 * را از بیرون صدا بزنید.
 */

import { useEffect, useRef, useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import cx from '../../utils/cx';
import Icon from '../../icons/Icon';
import {
	toChars,
	applyInput,
	applyBackspace,
	applyPaste,
	isComplete,
} from '../../utils/otpCore';
import { requestWebOtp } from '../../utils/webOtp';

let uid = 0;
const nextId = () => `rk-otp-${ ++uid }`;

export default function OtpInput( {
	/** تعداد رقم کد. */
	length = 5,
	value = '',
	onChange,
	/** فقط یک‌بار، در لحظهٔ گذار از ناقص به کامل صدا زده می‌شود — قلاب سابمیت خودکار. */
	onComplete,
	label,
	help,
	/** پیام خطا؛ هم‌زمان یک لرزش کوتاه روی کل گروه هم می‌زند. */
	error,
	/** در حال بررسی سمت سرور — جعبه‌ها قفل و کم‌رنگ می‌شوند. */
	isBusy = false,
	disabled = false,
	/** رقم‌ها به‌جای عدد، نقطه نشان داده شوند (پیش‌فرض خاموش — دیدن رقم برای تصحیح راحت‌تر است). */
	masked = false,
	size = 'md',
	autoFocus = false,
	/** تلاش برای خواندن خودکار کد از پیامک (WebOTP)؛ رجوع کنید به src/utils/webOtp.js. */
	webOtp = true,
	required = false,
	/** اگر بدهید، یک input مخفی با مقدار کامل رندر می‌شود — برای فرم‌های سنتی. */
	name,
	id,
	className,
	...props
} ) {
	const baseId = id || nextId();
	const boxRefs = useRef( [] );
	const wasCompleteRef = useRef( false );
	const commitRef = useRef();
	const prevValueRef = useRef( value );
	const [ shaking, setShaking ] = useState( false );

	const chars = toChars( value, length );

	const focusBox = ( index ) => {
		const target =
			boxRefs.current[ Math.max( 0, Math.min( index, length - 1 ) ) ];
		target?.focus();
		target?.select();
	};

	const commit = ( result ) => {
		onChange?.( result.chars.join( '' ) );
		focusBox( result.focusIndex );
	};

	// همیشه تازه‌ترین commit را نگه می‌دارد — فقط برای WebOTP لازم است، چون
	// آن یکی از پشتِ یک Promise و بعد از رندرهای بعدی صدا زده می‌شود و نباید
	// closure کهنه‌ای از commit را ببیند.
	useEffect( () => {
		commitRef.current = commit;
	} );

	// خطای بیرونی (کد رد شده) یک لرزش کوتاه می‌زند — بازخورد لمسیِ همان لحظه،
	// جدا از خودِ پیام خطا که زیر جعبه‌ها می‌ماند.
	useEffect( () => {
		if ( ! error ) {
			return undefined;
		}
		setShaking( true );
		const t = setTimeout( () => setShaking( false ), 420 );
		return () => clearTimeout( t );
	}, [ error ] );

	// کامل‌شدن edge-triggered است: فقط در گذار از ناقص به کامل صدا زده
	// می‌شود، نه هر بار که parent همان مقدار کامل را دوباره پاس بدهد (مثلاً
	// بعد از رد شدن اعتبارسنجی سمت سرور و ماندنِ همان کد در error).
	useEffect( () => {
		const complete = isComplete( chars );
		if ( complete && ! wasCompleteRef.current ) {
			wasCompleteRef.current = true;
			onComplete?.( chars.join( '' ) );
		} else if ( ! complete ) {
			wasCompleteRef.current = false;
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [ value, length ] );

	// اگر مقدار از بیرون به رشتهٔ خالی برگردد (parent برای تلاش دوباره پاک
	// کرده)، فوکوس به جعبهٔ اول برمی‌گردد — کاربر نباید خودش دستی کلیک کند.
	useEffect( () => {
		if ( value === '' && prevValueRef.current !== '' && ! disabled ) {
			focusBox( 0 );
		}
		prevValueRef.current = value;
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [ value ] );

	// WebOTP فقط یک‌بار در نصب درخواست می‌شود، نه با هر ضربه‌کلید — به همین
	// دلیل از commitRef استفاده می‌کند نه commit مستقیم، و از یک state خالی
	// شروع می‌کند: اگر پیامک برسد، کل کد را جایگزین می‌کند، نه ادامهٔ چیزی که
	// کاربر تا آن لحظه دستی تایپ کرده — پیش‌بینی‌پذیرتر از ادغام.
	useEffect( () => {
		if ( ! webOtp || disabled ) {
			return undefined;
		}
		const ac = new AbortController();
		requestWebOtp( ac.signal ).then( ( code ) => {
			if ( code ) {
				commitRef.current( applyPaste( toChars( '', length ), code ) );
			}
		} );
		return () => ac.abort();
	}, [ webOtp, disabled, length ] );

	// عمداً به‌جای ویژگی JSX «autoFocus» (که eslint-plugin-jsx-a11y با آن
	// مخالف است، چون معمولاً بی‌اجازهٔ کاربر فوکوس صفحه را می‌قاپد)، امری و
	// فقط یک‌بار در نصب اجرا می‌شود — پشت یک پرچمِ صریح که مصرف‌کننده خودش روشن
	// می‌کند، نه رفتار پیش‌فرض؛ برای صفحه‌ای که کل محتوایش همین فرم است (ورود
	// پیامکی)، ندادن فوکوس خودکار یعنی کاربر باید یک تپ اضافه بزند.
	useEffect( () => {
		if ( autoFocus ) {
			boxRefs.current[ 0 ]?.focus();
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [] );

	const onInput = ( index ) => ( event ) => {
		commit( applyInput( chars, index, event.target.value ) );
	};

	const onKeyDown = ( index ) => ( event ) => {
		if ( event.key === 'Backspace' && ! event.target.value ) {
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
		event.preventDefault();
		const text = event.clipboardData.getData( 'text' );
		commit( applyPaste( chars, text ) );
	};

	const onFocus = ( event ) => event.target.select();

	const helpId = help ? `${ baseId }-help` : undefined;
	const errorId = error ? `${ baseId }-error` : undefined;

	return (
		<div className={ cx( 'rk-field', className ) }>
			{ label && (
				<span className="rk-field__label" id={ `${ baseId }-label` }>
					{ label }
				</span>
			) }

			<div
				{ ...props }
				id={ baseId }
				dir="ltr"
				role="group"
				aria-labelledby={ label ? `${ baseId }-label` : undefined }
				aria-describedby={ helpId }
				className={ cx(
					'rk-otp',
					size !== 'md' && `rk-otp--${ size }`,
					{
						'rk-otp--error': !! error,
						'rk-otp--busy': isBusy,
						'rk-otp--shake': shaking,
					}
				) }
			>
				{ chars.map( ( digit, index ) => (
					<input
						// eslint-disable-next-line react/no-array-index-key
						key={ index }
						ref={ ( el ) => ( boxRefs.current[ index ] = el ) }
						type={ masked ? 'password' : 'text' }
						inputMode="numeric"
						pattern="[0-9]*"
						autoComplete={ index === 0 ? 'one-time-code' : 'off' }
						maxLength={ 1 }
						className="rk-otp__box"
						value={ digit }
						disabled={ disabled || isBusy }
						required={ required }
						aria-label={ sprintf(
							/* translators: 1: digit position, 2: total digits */
							__( 'رقم %1$d از %2$d', 'rahkar-ui' ),
							index + 1,
							length
						) }
						aria-invalid={ error ? 'true' : undefined }
						aria-errormessage={ errorId }
						onChange={ onInput( index ) }
						onKeyDown={ onKeyDown( index ) }
						onPaste={ onPaste }
						onFocus={ onFocus }
					/>
				) ) }
			</div>

			{ name && <input type="hidden" name={ name } value={ value } /> }

			{ help && ! error && (
				<p className="rk-field__help" id={ helpId }>
					{ help }
				</p>
			) }

			{ error && (
				<p className="rk-field__error" id={ errorId } role="alert">
					<Icon name="alert" size="sm" />
					{ error }
				</p>
			) }
		</div>
	);
}
