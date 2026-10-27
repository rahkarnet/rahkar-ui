/**
 * SegmentedControl — انتخاب تک‌گزینه‌ای افقی
 *
 * روی `ButtonGroup` وردپرس سوار نشده، چون `ButtonGroup` فقط یک ظرف بصری است:
 * نه وضعیت انتخاب‌شده دارد، نه نقش `radiogroup`، نه پیمایش با کلید جهت. آنچه
 * اینجا لازم است یک گروه رادیو واقعی است که فقط شکلش مثل دکمه باشد.
 *
 * کِی به‌جای `Select`: وقتی گزینه‌ها سه‌تا یا کمترند و مقایسه‌شان تصویری است —
 * ترازبندی راست/وسط/چپ، دسکتاپ/تبلت/موبایل. فهرست کشویی برای این کار یعنی
 * کاربر باید باز کند تا ببیند چه چیزهایی هست و کدام انتخاب شده.
 *
 * جهت کلیدها: این سیستم راست‌به‌چپ است، پس ArrowLeft یعنی «بعدی» و
 * ArrowRight یعنی «قبلی». ArrowUp/ArrowDown هم کار می‌کنند و مستقل از جهت‌اند.
 */

import { useRef } from '@wordpress/element';
import cx from '../../utils/cx';
import Icon from '../../icons/Icon';

export default function SegmentedControl( {
	/** نام دسترس‌پذیر گروه — برای صفحه‌خوان اجباری است. */
	label,
	/** `[ { value, label, icon?, title?, disabled? } ]` */
	options = [],
	value,
	onChange,
	size = 'md',
	/** فقط آیکون نشان داده شود؛ برچسب به `aria-label` می‌رود. */
	iconOnly = false,
	/** تمام‌عرض شود و گزینه‌ها عرض را مساوی تقسیم کنند. */
	isFullWidth = false,
	disabled = false,
	className,
	...props
} ) {
	const groupRef = useRef( null );

	// اگر هیچ گزینه‌ای انتخاب نشده، اولی باید با Tab قابل رسیدن باشد؛ وگرنه
	// کل گروه از مسیر کیبورد می‌افتد.
	const selectedIndex = options.findIndex( ( o ) => o.value === value );
	const tabbableIndex = selectedIndex > -1 ? selectedIndex : 0;

	const move = ( from, step ) => {
		const count = options.length;
		let index = from;

		// از گزینهٔ غیرفعال رد می‌شویم. حلقه حداکثر به اندازهٔ تعداد گزینه‌ها
		// می‌چرخد، پس اگر همه غیرفعال باشند هم گیر نمی‌کند.
		for ( let attempt = 0; attempt < count; attempt++ ) {
			index = ( index + step + count ) % count;
			if ( ! options[ index ].disabled ) {
				onChange?.( options[ index ].value );
				groupRef.current
					?.querySelectorAll( '.rk-segmented__option' )
					[ index ]?.focus();
				return;
			}
		}
	};

	const onKeyDown = ( event, index ) => {
		switch ( event.key ) {
			case 'ArrowLeft':
			case 'ArrowDown':
				event.preventDefault();
				move( index, 1 );
				break;
			case 'ArrowRight':
			case 'ArrowUp':
				event.preventDefault();
				move( index, -1 );
				break;
			case 'Home':
				event.preventDefault();
				move( -1, 1 );
				break;
			case 'End':
				event.preventDefault();
				move( 0, -1 );
				break;
			default:
		}
	};

	return (
		<div
			{ ...props }
			ref={ groupRef }
			role="radiogroup"
			aria-label={ label }
			className={ cx(
				'rk-segmented',
				size !== 'md' && `rk-segmented--${ size }`,
				{
					'rk-segmented--icon-only': iconOnly,
					'rk-segmented--full': isFullWidth,
				},
				className
			) }
		>
			{ options.map( ( option, index ) => {
				const selected = option.value === value;

				return (
					<button
						key={ option.value }
						type="button"
						role="radio"
						aria-checked={ selected }
						aria-label={
							iconOnly ? option.title || option.label : undefined
						}
						tabIndex={ index === tabbableIndex ? 0 : -1 }
						disabled={ disabled || option.disabled }
						className={ cx( 'rk-segmented__option', {
							'is-selected': selected,
						} ) }
						onClick={ () => onChange?.( option.value ) }
						onKeyDown={ ( event ) => onKeyDown( event, index ) }
					>
						{ option.icon && (
							<Icon
								name={ option.icon }
								size={ size === 'lg' ? 'md' : 'sm' }
							/>
						) }
						{ ! iconOnly && (
							<span className="rk-segmented__label">
								{ option.label }
							</span>
						) }
					</button>
				);
			} ) }
		</div>
	);
}
