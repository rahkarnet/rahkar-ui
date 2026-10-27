/**
 * BuilderLayout — پوستهٔ سه‌ستونی بوم
 *
 * پالت | بوم | بازرس. اگر بازرسی ندهید، دوستونی می‌شود.
 *
 * چرا اصلاً کامپوننت شد و در CSS مصرف‌کننده نماند: عرض پیشخوان وردپرس ثابت
 * نیست. منوی مدیریت باز است یا جمع، و صفحه ممکن است روی تبلت باز شود. یک
 * چیدمان سه‌ستونیِ ساده در این عرض‌ها بوم را به ستونی ۳۰۰ پیکسلی تبدیل
 * می‌کند که هیچ سربرگی در آن جا نمی‌شود.
 *
 * پس زیر عرض معین، بازرس از جریان بیرون می‌رود و روی بوم می‌نشیند. این را با
 * container query می‌سنجیم نه media query: آنچه اهمیت دارد عرضِ خودِ بوم
 * است، نه عرض پنجره — و این دو در پیشخوان وردپرس با هم فرق دارند.
 */

import { Button, cx } from 'rahkar-ui';

export default function BuilderLayout( {
	/** ستون پالت. */
	palette,
	/** ستون بازرس — تنظیمات ویجت انتخاب‌شده. */
	inspector,
	inspectorTitle = 'تنظیمات',
	/**
	 * بازرس باز است یا نه. در عرض‌های بزرگ فقط ستون را خالی/پر می‌کند؛ در
	 * عرض کم، همین است که کشو را باز و بسته می‌کند.
	 */
	inspectorOpen = true,
	onInspectorClose,
	className,
	children,
	...props
} ) {
	/*
	 * پوستهٔ بیرونی فقط برای container query است و هیچ کار دیگری نمی‌کند.
	 *
	 * لازم است چون یک عنصر نمی‌تواند container خودش را کوئری کند: اگر
	 * `container-type` روی همان `.rk-blayout` باشد که قاعده‌های `@container`
	 * هدفش قرار می‌دهند، هیچ‌کدام از آن قاعده‌ها هرگز فعال نمی‌شوند و چیدمان
	 * برای همیشه در حالت تک‌ستونی می‌ماند — بی‌هیچ خطایی. (همین یک بار در
	 * سربرگ‌ساز واقعی اتفاق افتاد و تا وقتی کسی صفحه را ندید معلوم نشد.)
	 */
	return (
		<div className="rk-blayout-shell">
			<div
				{ ...props }
				className={ cx(
					'rk-blayout',
					{
						'rk-blayout--with-palette': !! palette,
						'rk-blayout--with-inspector': !! inspector,
						'is-inspector-open': !! inspector && inspectorOpen,
					},
					className
				) }
			>
				{ palette && (
					<aside className="rk-blayout__palette">{ palette }</aside>
				) }

				<main className="rk-blayout__canvas">{ children }</main>

				{ inspector && inspectorOpen && (
					<aside
						className="rk-blayout__inspector"
						aria-label={ inspectorTitle }
					>
						<header className="rk-blayout__inspector-head">
							<h2 className="rk-blayout__inspector-title">
								{ inspectorTitle }
							</h2>

							{ /*
						   دکمهٔ بستن فقط در عرض کم دیده می‌شود (CSS). در عرض
						   بزرگ بازرس یک ستون است، نه کشو، و بستنش معنا ندارد.
						*/ }
							{ onInspectorClose && (
								<Button
									size="sm"
									icon="close"
									className="rk-blayout__inspector-close"
									aria-label="بستن تنظیمات"
									onClick={ onInspectorClose }
								/>
							) }
						</header>

						<div className="rk-blayout__inspector-body">
							{ inspector }
						</div>
					</aside>
				) }
			</div>
		</div>
	);
}
