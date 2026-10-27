/**
 * Checkbox — انتخاب چندتایی
 *
 * `Toggle` برای «این قابلیت روشن باشد یا نه» است و اثرش فوری است. چک‌باکس
 * برای انتخاب از میان چند مورد است — «کدام فیلدها اجباری‌اند»، «کدام روزها» —
 * و معمولاً با دکمهٔ ذخیره معنا پیدا می‌کند. یکی را جای دیگری نگذارید.
 *
 * روی `<input type="checkbox">` بومی سوار است، نه `CheckboxControl` وردپرس:
 * آن یکی حالت نیمه‌انتخاب (`indeterminate`) را پشتیبانی نمی‌کند و برچسبش را هم
 * خودش می‌چیند که با `FormRow` یک‌شکل نمی‌شود.
 */

import { useEffect, useRef } from '@wordpress/element';
import cx from '../../utils/cx';

let uid = 0;
const nextId = () => `rk-checkbox-${ ++uid }`;

export default function Checkbox( {
	checked = false,
	/** حالت سوم «بعضی انتخاب‌شده» — برای چک‌باکسِ «همه». فقط ظاهری است. */
	indeterminate = false,
	onChange,
	label,
	help,
	disabled = false,
	id,
	className,
	...props
} ) {
	const inputRef = useRef( null );
	const controlId = useRef( id || nextId() ).current;
	const helpId = help ? `${ controlId }-help` : undefined;

	// `indeterminate` ویژگی HTML نیست و فقط از راه DOM تنظیم می‌شود.
	useEffect( () => {
		if ( inputRef.current ) {
			inputRef.current.indeterminate = indeterminate && ! checked;
		}
	}, [ indeterminate, checked ] );

	return (
		<div
			className={ cx(
				'rk-checkbox',
				disabled && 'is-disabled',
				className
			) }
		>
			<span className="rk-checkbox__box">
				<input
					{ ...props }
					ref={ inputRef }
					id={ controlId }
					type="checkbox"
					className="rk-checkbox__input"
					checked={ checked }
					disabled={ disabled }
					aria-describedby={ helpId }
					onChange={ ( event ) =>
						onChange?.( event.target.checked, event )
					}
				/>
				<svg
					className="rk-checkbox__mark"
					viewBox="0 0 16 16"
					aria-hidden="true"
					focusable="false"
				>
					<path className="rk-checkbox__tick" d="M3.5 8.5l3 3 6-7" />
					<path className="rk-checkbox__dash" d="M4 8h8" />
				</svg>
			</span>

			{ ( label || help ) && (
				<span className="rk-checkbox__text">
					{ label && (
						<label
							className="rk-checkbox__label"
							htmlFor={ controlId }
						>
							{ label }
						</label>
					) }
					{ help && (
						<span className="rk-checkbox__help" id={ helpId }>
							{ help }
						</span>
					) }
				</span>
			) }
		</div>
	);
}
