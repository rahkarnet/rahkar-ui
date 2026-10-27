/**
 * ColorField — انتخاب رنگ از پالت، یا دلخواه
 *
 * WHY A POPOVER AND NOT AN OPEN PALETTE
 *
 * نسخهٔ اول `ColorPalette` را مستقیم رندر می‌کرد. درست کار می‌کرد و در عمل
 * بد بود: هر فیلد رنگ حدود ۳۰ نمونه‌رنگ، یک کادر پیش‌نمایش و یک دکمهٔ
 * «پاکسازی» بود — سه فیلد رنگ کل ستون تنظیمات را می‌خورد و بقیهٔ کنترل‌ها
 * زیر خط دید می‌رفتند.
 *
 * حالا هر فیلد **یک ردیف** است: نمونه‌رنگ کوچک، نام، و مقدار فعلی. پالت
 * وقتی باز می‌شود که کاربر واقعاً بخواهد رنگ را عوض کند — یعنی یک بار، نه
 * همیشه.
 *
 * WHAT IT STORES, AND WHY THAT MATTERS
 *
 * وقتی کاربر رنگی از پالت برمی‌دارد، این کامپوننت **اسلاگ** آن را برمی‌گرداند
 * نه کد رنگ را. تفاوتش را روزی می‌فهمی که پالت عوض شود: مقدار ذخیره‌شدهٔ
 * `#0a66c2` همان‌جا می‌ماند و از بقیهٔ سایت جا می‌ماند، ولی `primary` خودش
 * به‌روز می‌شود.
 *
 * رنگ دلخواه ناگزیر به‌صورت کد hex ذخیره می‌شود — همان‌جاست که کاربر آگاهانه
 * از پالت بیرون زده.
 */

import { ColorPalette, Dropdown } from '@wordpress/components';
import cx from '../../utils/cx';

let uid = 0;
const nextId = () => `rk-color-${ ++uid }`;

/**
 * اسلاگ ذخیره‌شده را به کد رنگ برمی‌گرداند تا نمونه‌رنگ درست نشان داده شود.
 *
 * @param {string} value   مقدار ذخیره‌شده — اسلاگ یا کد رنگ.
 * @param {Array}  palette `[ { name, slug, color } ]`
 * @return {string|undefined} کد رنگ قابل نمایش.
 */
export function resolveColor( value, palette = [] ) {
	if ( ! value ) {
		return undefined;
	}

	if ( value.startsWith( '#' ) ) {
		return value;
	}

	const found = palette.find( ( entry ) => entry.slug === value );
	return found ? found.color : undefined;
}

/**
 * نامی که کنار نمونه‌رنگ نوشته می‌شود.
 *
 * @param {string} value   مقدار ذخیره‌شده.
 * @param {Array}  palette پالت.
 * @return {string} نام پالت، یا خود کد رنگ.
 */
function colorLabel( value, palette ) {
	if ( ! value ) {
		return 'پیش‌فرض';
	}

	const found = palette.find( ( entry ) => entry.slug === value );
	return found ? found.name || found.slug : value;
}

export default function ColorField( {
	label,
	/** اسلاگ پالت یا کد hex. رشتهٔ خالی یعنی «تعیین‌نشده». */
	value = '',
	onChange,
	/** `[ { name, slug, color } ]` — معمولاً از theme.json می‌آید. */
	palette = [],
	help,
	clearable = true,
	disabled = false,
	id,
	className,
	...props
} ) {
	const controlId = id || nextId();
	const helpId = help ? `${ controlId }-help` : undefined;
	const color = resolveColor( value, palette );

	const handle = ( picked ) => {
		if ( ! picked ) {
			onChange?.( '' );
			return;
		}

		/*
		 * `ColorPalette` همیشه کد رنگ می‌دهد، حتی وقتی کاربر روی نمونه‌رنگ
		 * پالت کلیک کرده. پس خودمان برمی‌گردانیم به اسلاگ — وگرنه پیوند با
		 * theme.json همین‌جا قطع می‌شد.
		 */
		const match = palette.find(
			( entry ) =>
				entry.color &&
				entry.color.toLowerCase() === String( picked ).toLowerCase()
		);

		onChange?.( match ? match.slug : picked );
	};

	return (
		<div { ...props } className={ cx( 'rk-color', className ) }>
			<Dropdown
				className="rk-color__wrap"
				popoverProps={ {
					placement: 'bottom-start',
					className: 'rk-color__popover',
				} }
				renderToggle={ ( { isOpen, onToggle } ) => (
					<button
						type="button"
						className="rk-color__toggle"
						id={ controlId }
						disabled={ disabled }
						aria-expanded={ isOpen }
						aria-describedby={ helpId }
						onClick={ onToggle }
					>
						<span
							className={ cx( 'rk-color__swatch', {
								'is-empty': ! color,
							} ) }
							style={ color ? { background: color } : undefined }
							aria-hidden="true"
						/>
						<span className="rk-color__label">{ label }</span>
						<span className="rk-color__value">
							{ colorLabel( value, palette ) }
						</span>
					</button>
				) }
				renderContent={ () => (
					<div className="rk-color__panel">
						<ColorPalette
							value={ color }
							colors={ palette }
							onChange={ handle }
							clearable={ clearable }
							disableCustomColors={ false }
							__nextHasNoMargin
						/>
					</div>
				) }
			/>

			{ help && (
				<p className="rk-field__help" id={ helpId }>
					{ help }
				</p>
			) }
		</div>
	);
}
