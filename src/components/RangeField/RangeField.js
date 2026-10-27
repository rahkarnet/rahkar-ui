/**
 * RangeField — لغزنده
 *
 * روی `RangeControl` بستهٔ ‎@wordpress/components‎ سوار نشده و روی
 * `NumberField` خودمان هم نه. دلیلش برای دومی مهم‌تر است:
 *
 * `NumberField` برای عددی است که کاربر **می‌داند** چه می‌خواهد — تعداد روز،
 * مبلغ، سقف تلاش. تایپ می‌کند و رد می‌شود. لغزنده برای عددی است که کاربر
 * **نمی‌داند** و باید ببیند: شفافیت، بلور، اشباع. آنجا تایپ‌کردن یعنی حدس
 * زدن و رفت‌وبرگشت.
 *
 * دو کنترل برای دو کار، نه یک کنترل با یک پراپ اضافه.
 *
 * چرا `RangeControl` وردپرس نه: مارک‌آپ داخلی‌اش را با emotion می‌سازد و
 * شمارندهٔ کنارش یک `NumberControl` کامل است. اینجا فقط یک عدد خوانده
 * می‌شود، و ظاهرِ ریل و دسته باید با بقیهٔ این سیستم یکی باشد.
 */

import cx from '../../utils/cx';

let uid = 0;
const nextId = () => `rk-range-${ ++uid }`;

export default function RangeField( {
	label,
	value = 0,
	onChange,
	min = 0,
	max = 100,
	step = 1,
	/** واحدی که کنار عدد نشان داده می‌شود — «٪»، «px». */
	unit,
	help,
	disabled = false,
	id,
	className,
	...props
} ) {
	const controlId = id || nextId();
	const helpId = help ? `${ controlId }-help` : undefined;

	/*
	 * درصد پیشرفت را به CSS می‌دهیم تا بخش پرشدهٔ ریل رنگ بگیرد. مرورگرها
	 * برای این کار سلکتور استانداردی ندارند و تنها راه بی‌دردسر همین است.
	 */
	const filled = max === min ? 0 : ( ( value - min ) / ( max - min ) ) * 100;

	return (
		<div className={ cx( 'rk-range', className ) }>
			{ label && (
				<label className="rk-field__label" htmlFor={ controlId }>
					{ label }
				</label>
			) }

			<div className="rk-range__control">
				<input
					{ ...props }
					id={ controlId }
					className="rk-range__input"
					type="range"
					value={ value }
					min={ min }
					max={ max }
					step={ step }
					disabled={ disabled }
					aria-describedby={ helpId }
					style={ { '--rk-range-filled': `${ filled }%` } }
					onChange={ ( event ) =>
						onChange?.( Number( event.target.value ) )
					}
				/>

				{ /* `output` و نه `span`: صفحه‌خوان تغییرش را می‌خواند. */ }
				<output className="rk-range__value" htmlFor={ controlId }>
					{ value }
					{ unit && <span className="rk-range__unit">{ unit }</span> }
				</output>
			</div>

			{ help && (
				<p className="rk-field__help" id={ helpId }>
					{ help }
				</p>
			) }
		</div>
	);
}
