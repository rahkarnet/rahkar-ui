/**
 * SaveBar — نوار ذخیرهٔ چسبان
 *
 * بوم بلند است و دکمهٔ ذخیره نباید ته صفحه گم شود.
 *
 * دربارهٔ `attachFormGuard`: در نقشهٔ راه نوشته بودیم این نوار به آن وصل
 * می‌شود. سر پیاده‌سازی معلوم شد جور نیست — آن ابزار یک `<form>` واقعی
 * می‌خواهد و خودش فیلدها را می‌پاید تا بفهمد چه عوض شده. در بوم ری‌اکتی،
 * وضعیت «ذخیره‌نشده» را مصرف‌کننده می‌داند، نه DOM. پس تنها چیزی که از آن
 * الگو اینجا لازم بود — هشدار هنگام بستن صفحه — همین‌جا و در شش خط نوشته شده.
 *
 * این کامپوننت تصمیم نمی‌گیرد ذخیره چطور کار کند. فقط وضعیت را نشان می‌دهد و
 * دو دکمه دارد؛ مثل `VerticalTabs` که تصمیم نمی‌گیرد ذخیره سمت سرور باشد یا
 * سمت کلاینت.
 */

import { useEffect } from '@wordpress/element';
import { Button, Icon, cx } from 'rahkar-ui';

export default function SaveBar( {
	/** تغییر ذخیره‌نشده‌ای هست؟ */
	dirty = false,
	isBusy = false,
	onSave,
	onDiscard,
	/** پیام کوتاه کنار دکمه‌ها — «ذخیره شد»، «خطا در ذخیره». */
	status,
	/** `info` | `success` | `error` */
	statusTone = 'info',
	saveLabel = 'ذخیره تغییرات',
	discardLabel = 'بازگرداندن',
	dirtyLabel = 'تغییر ذخیره‌نشده',
	/**
	 * هنگام بستن صفحه با تغییر ذخیره‌نشده هشدار بدهد.
	 *
	 * خاموشش کنید اگر خودتان جای دیگری همین کار را می‌کنید — دو هشدار
	 * هم‌زمان ممکن نیست، ولی دو ثبت‌کنندهٔ رویداد بی‌دلیل است.
	 */
	confirmLeave = true,
	/** محتوای اضافه — سمت مقابل دکمه‌ها می‌نشیند. */
	children,
	className,
	...props
} ) {
	useEffect( () => {
		if ( ! confirmLeave || ! dirty ) {
			return;
		}

		/*
		 * مرورگرهای امروزی متن دلخواه را نشان نمی‌دهند و پیام خودشان را
		 * می‌گذارند؛ فقط `preventDefault` است که پنجره را می‌آورد.
		 */
		const onBeforeUnload = ( event ) => {
			event.preventDefault();
			event.returnValue = '';
		};

		window.addEventListener( 'beforeunload', onBeforeUnload );
		return () =>
			window.removeEventListener( 'beforeunload', onBeforeUnload );
	}, [ confirmLeave, dirty ] );

	return (
		<div
			{ ...props }
			className={ cx( 'rk-savebar', dirty && 'is-dirty', className ) }
		>
			<span className="rk-savebar__state">
				{ dirty && (
					<span className="rk-savebar__dirty">
						<span className="rk-savebar__dot" aria-hidden="true" />
						{ dirtyLabel }
					</span>
				) }

				{ status && (
					<span
						className={ cx(
							'rk-savebar__status',
							`rk-savebar__status--${ statusTone }`
						) }
						role="status"
						aria-live="polite"
					>
						{ 'error' === statusTone && (
							<Icon name="alert" size="sm" />
						) }
						{ 'success' === statusTone && (
							<Icon name="check" size="sm" />
						) }
						{ status }
					</span>
				) }
			</span>

			{ children }

			<span className="rk-savebar__actions">
				{ onDiscard && (
					<Button
						variant="secondary"
						disabled={ ! dirty || isBusy }
						onClick={ onDiscard }
					>
						{ discardLabel }
					</Button>
				) }

				<Button
					variant="primary"
					isBusy={ isBusy }
					disabled={ ! dirty && ! isBusy }
					onClick={ onSave }
				>
					{ saveLabel }
				</Button>
			</span>
		</div>
	);
}
