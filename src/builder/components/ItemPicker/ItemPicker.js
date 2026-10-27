/**
 * ItemPicker — انتخاب یک آیتم از شبکه‌ای تصویری
 *
 * WHY A MODAL AND NOT A MENU
 *
 * نسخهٔ اول این کار را با `DropdownMenu` می‌کرد: یک فهرست متنی زیر دکمهٔ «+».
 * کار می‌کرد و کوچک بود، ولی روی بوم واقعی ضعیف بود و دلیلش ساده است —
 * **ویجت‌ها را با شکلشان می‌شناسند، نه با نامشان.** فهرستی از ده سطر متنیِ
 * هم‌شکل، کاربر را مجبور می‌کند هر بار بخواند؛ شبکه‌ای از کارت‌های آیکون‌دار
 * را یک‌نگاهه می‌شود اسکن کرد.
 *
 * مودال هم اینجا لایهٔ اضافه نیست: انتخاب ویجت کاری است که کاربر برای انجامش
 * از بوم جدا می‌شود، و تلهٔ فوکوس و Esc و بازگرداندن فوکوس را `Modal` رایگان
 * می‌دهد.
 *
 * WHAT IT DOES NOT KNOW
 *
 * هیچ‌چیز دربارهٔ «ویجت». فقط آیتم می‌گیرد و کلید برمی‌گرداند. همان مرزی که
 * در `BUILDER.md` نوشته شده: دیزاین سیستم نباید بداند «لوگو» چیست. برای همین
 * صفحه‌محصول‌ساز هم می‌تواند بی‌تغییر از آن استفاده کند.
 */

import { useMemo, useState } from '@wordpress/element';
import { EmptyState, Icon, Modal, TextField, cx } from 'rahkar-ui';

/**
 * از این تعداد به بالا، جست‌وجو خودش ظاهر می‌شود.
 *
 * زیر این عدد، کادر جست‌وجو فقط شلوغی است — کل شبکه در یک نگاه جا می‌شود.
 * سربرگ‌ساز ده ویجت دارد و کادری نمی‌بیند؛ صفحه‌محصول‌ساز که بزرگ‌تر خواهد
 * بود، خودش می‌بیند.
 */
const SEARCH_THRESHOLD = 12;

export default function ItemPicker( {
	title = 'افزودن',
	/** توضیح یک‌خطی زیر عنوان. */
	description,
	/** `[ { key, label, icon?, description?, disabled?, note? } ]` */
	items = [],
	/** `( key, item ) => void` — با انتخاب یک آیتم صدا زده می‌شود. */
	onPick,
	onRequestClose,
	/** جست‌وجو. پیش‌فرض: خودش تصمیم می‌گیرد (بالای ۱۲ آیتم). */
	searchable,
	size = 'lg',
	className,
	...props
} ) {
	const [ query, setQuery ] = useState( '' );

	const showSearch =
		undefined === searchable ? items.length > SEARCH_THRESHOLD : searchable;

	const visible = useMemo( () => {
		const needle = query.trim();

		if ( ! needle ) {
			return items;
		}

		return items.filter( ( item ) =>
			String( item.label ).includes( needle )
		);
	}, [ items, query ] );

	return (
		<Modal
			{ ...props }
			title={ title }
			subtitle={ description }
			size={ size }
			onRequestClose={ onRequestClose }
			className={ cx( 'rk-picker', className ) }
		>
			{ showSearch && (
				<TextField
					label="جست‌وجو"
					value={ query }
					onChange={ setQuery }
					placeholder="نام آیتم…"
				/>
			) }

			{ visible.length > 0 ? (
				<ul className="rk-picker__grid">
					{ visible.map( ( item ) => (
						<li key={ item.key }>
							<button
								type="button"
								className={ cx( 'rk-picker__item', {
									'is-disabled': item.disabled,
								} ) }
								disabled={ item.disabled }
								onClick={ () => onPick?.( item.key, item ) }
							>
								<span className="rk-picker__glyph">
									<Icon
										name={ item.icon || 'package' }
										size="lg"
									/>
								</span>

								<span className="rk-picker__label">
									{ item.label }
								</span>

								{ /*
								   دلیل غیرفعال بودن همیشه نوشته می‌شود.
								   کارت خاکستریِ بی‌توضیح، کاربر را به این
								   فکر می‌اندازد که چیزی خراب است.
								*/ }
								{ item.disabled && (
									<span className="rk-picker__note">
										{ item.note || 'اضافه شده' }
									</span>
								) }

								{ ! item.disabled && item.description && (
									<span className="rk-picker__note">
										{ item.description }
									</span>
								) }
							</button>
						</li>
					) ) }
				</ul>
			) : (
				<EmptyState
					inset
					icon="search"
					title="چیزی پیدا نشد"
					description="نام دیگری را امتحان کنید."
				/>
			) }
		</Modal>
	);
}
