/**
 * DropdownMenu — منوی کشویی عملیات
 *
 * روی `Dropdown` بستهٔ ‎@wordpress/components‎ سوار است، به همان دلیلی که
 * `Modal` سوار شد: رفتار، نه ظاهر. موقعیت‌یابی نسبت به دکمه، بستن با کلیک
 * بیرون، بستن با Esc و بازگرداندن فوکوس به دکمه — چیزهایی که بازنویسی‌شان
 * از صفر همیشه یک حالت لبه‌ای جا می‌اندازد.
 *
 * ولی محتوای منو کامل مال خودمان است (`.rk-menu`)، و پوستهٔ پاپ‌اور وردپرس در
 * CSS خنثی می‌شود. یعنی همین کلاس‌ها روی مارک‌آپ سادهٔ PHP هم کار می‌کنند.
 *
 * دربارهٔ نقش‌ها: `role="menu"` یعنی کاربر انتظار پیمایش با کلید جهت دارد.
 * اعلام‌کردن نقش بدون پیاده‌سازی آن، از اعلام‌نکردنش بدتر است — پس پیمایش
 * پایین‌تر واقعاً پیاده شده و همهٔ گزینه‌ها `tabindex="-1"` می‌گیرند.
 */

import { Dropdown } from '@wordpress/components';
import { Fragment, useEffect, useRef } from '@wordpress/element';
import Button from '../Button';
import Icon from '../../icons/Icon';
import cx from '../../utils/cx';

/**
 * پیمایش با کلید جهت داخل منو.
 *
 * فهرست گزینه‌ها از خود DOM خوانده می‌شود نه از آرایهٔ `items`، چون گزینهٔ
 * غیرفعال و سرتیتر گروه نباید فوکوس بگیرند و فیلترکردنشان در DOM یک خط است.
 *
 * سلکتور با `^=` نوشته شده تا `menuitemradio` (گزینهٔ دارای وضعیت انتخاب) را
 * هم بگیرد، نه فقط `menuitem` خالی.
 *
 * @param {KeyboardEvent} event رویداد کلید روی ظرف منو.
 */
function handleMenuKeys( event ) {
	const keys = [ 'ArrowDown', 'ArrowUp', 'Home', 'End' ];
	if ( ! keys.includes( event.key ) ) {
		return;
	}

	const menu = event.currentTarget;
	const options = Array.from(
		menu.querySelectorAll( '[role^="menuitem"]:not([disabled])' )
	);
	if ( ! options.length ) {
		return;
	}

	event.preventDefault();

	const last = options.length - 1;
	const current = options.indexOf( menu.ownerDocument.activeElement );
	let next;

	if ( 'Home' === event.key ) {
		next = 0;
	} else if ( 'End' === event.key ) {
		next = last;
	} else if ( -1 === current ) {
		// فوکوس هنوز روی خود منوست: ArrowDown باید اولین گزینه را بگیرد و
		// ArrowUp آخرین را — نه آنچه از حساب پیمانه‌ای در می‌آید.
		next = 'ArrowDown' === event.key ? 0 : last;
	} else {
		const step = 'ArrowDown' === event.key ? 1 : -1;
		next = ( current + step + options.length ) % options.length;
	}

	options[ next ].focus();
}

/**
 * ظرف منو — و تنها کاری که جز نگه‌داشتن گزینه‌ها می‌کند: بردن فوکوس به داخل.
 *
 * همین یک خط رفتار، کل باز و بسته شدن منو را نگه می‌دارد.
 *
 * `Dropdown` وردپرس بسته‌شدن را از روی **خارج شدن فوکوس** تشخیص می‌دهد
 * (`onFocusOutside` روی پاپ‌اور). اگر فوکوس هیچ‌وقت وارد پاپ‌اور نشود، هیچ‌وقت
 * هم خارج نمی‌شود — و منو تا ابد باز می‌ماند: نه کلیک بیرون می‌بنددش، نه
 * Escape. دقیقاً همین در سربرگ‌ساز واقعی افتاد و ده منو هم‌زمان باز ماندند.
 *
 * چرا خودِ وردپرس این کار را نکرد: `focusOnMount="firstElement"` دنبال اولین
 * عنصر tabbable می‌گردد و در این منو همهٔ گزینه‌ها عمداً `tabindex="-1"` دارند
 * (الگوی roving tabindex). پس چیزی پیدا نمی‌کند.
 *
 * و چرا به‌جای tabbable کردن اولین گزینه، خودمان فوکوس می‌دهیم: اگر وردپرس
 * فوکوس را روی پوستهٔ پاپ‌اور بگذارد، آن پوسته **والدِ** این div است و رویداد
 * کلید از والد به فرزند نمی‌رسد — کلیدهای جهت در سکوت از کار می‌افتادند.
 *
 * @param {Object}   props           پراپ‌ها.
 * @param {string}   props.label     نام دسترس‌پذیر منو.
 * @param {Function} props.onKeyDown پیمایش با کلید جهت.
 * @param {*}        props.children  گزینه‌ها.
 * @return {JSX.Element} ظرف منو.
 */
function MenuPanel( { label, onKeyDown, children } ) {
	const ref = useRef( null );

	useEffect( () => {
		const node = ref.current;
		const doc = node?.ownerDocument;
		const opener = doc?.activeElement;

		node?.focus();

		return () => {
			/*
			 * فوکوس به دکمه‌ای که منو را باز کرد برمی‌گردد.
			 *
			 * چون `focusOnMount` را خاموش کردیم، بازگرداندن فوکوسِ خودِ
			 * وردپرس هم دیگر کار نمی‌کند و فوکوس روی `body` گم می‌شد — یعنی
			 * کاربر کیبورد بعد از بستن منو باید از اول کل صفحه را Tab بزند.
			 *
			 * شرط `body` عمدی است: اگر کاربر روی دکمهٔ دیگری کلیک کرده باشد،
			 * فوکوس همان‌جاست و پس گرفتنش یعنی پریدن وسط کار او.
			 */
			if ( ! doc || doc.activeElement !== doc.body ) {
				return;
			}
			if ( opener && opener.isConnected ) {
				opener.focus();
			}
		};
	}, [] );

	return (
		<div
			ref={ ref }
			className="rk-menu"
			role="menu"
			aria-label={ label }
			tabIndex={ -1 }
			onKeyDown={ onKeyDown }
		>
			{ children }
		</div>
	);
}

/**
 * یک گزینهٔ منو — دکمه یا لینک، بسته به اینکه `href` دارد یا نه.
 *
 * @param {Object}   props         پراپ‌ها.
 * @param {Object}   props.item    تعریف گزینه.
 * @param {Function} props.onClose بستن منو؛ از `Dropdown` می‌آید.
 */
function MenuItem( { item, onClose } ) {
	const className = cx(
		'rk-menu__item',
		item.destructive && 'rk-menu__item--destructive',
		item.selected && 'is-selected'
	);

	const body = (
		<>
			{ item.icon && <Icon name={ item.icon } size="sm" /> }
			<span className="rk-menu__label">{ item.label }</span>
			{ item.hint && (
				<span className="rk-menu__hint">{ item.hint }</span>
			) }
		</>
	);

	if ( item.href ) {
		return (
			<a
				className={ className }
				role="menuitem"
				tabIndex={ -1 }
				href={ item.href }
				target={ item.target }
				rel={ '_blank' === item.target ? 'noreferrer' : undefined }
				onClick={ onClose }
			>
				{ body }
			</a>
		);
	}

	/*
	 * گزینه‌ای که وضعیت انتخاب دارد `menuitemradio` است نه `menuitem`.
	 * `aria-checked` روی `menuitem` خالی اصلاً معتبر نیست و صفحه‌خوان
	 * نادیده‌اش می‌گیرد — یعنی نشانهٔ «این یکی فعال است» در سکوت گم می‌شود.
	 */
	const hasState = undefined !== item.selected;

	return (
		<button
			type="button"
			className={ className }
			role={ hasState ? 'menuitemradio' : 'menuitem' }
			tabIndex={ -1 }
			disabled={ item.disabled }
			aria-checked={ hasState ? !! item.selected : undefined }
			onClick={ () => {
				item.onClick?.( item );
				// گزینه‌ای مثل «نمایش/پنهان» ممکن است بخواهد منو باز بماند.
				if ( false !== item.closeOnClick ) {
					onClose();
				}
			} }
		>
			{ body }
		</button>
	);
}

export default function DropdownMenu( {
	/** نام دسترس‌پذیر دکمه — و اگر `showLabel` باشد، متن دیدنی‌اش. */
	label,
	icon = 'more-vertical',
	/** برچسب کنار آیکون هم دیده شود؛ پیش‌فرض دکمهٔ فقط‌آیکون است. */
	showLabel = false,
	/**
	 * آرایهٔ گزینه‌ها. هر گزینه:
	 *   { key, label, icon?, onClick, href?, target?, hint?, disabled?,
	 *     destructive?, selected?, closeOnClick?, separatorBefore? }
	 * گزینه‌ای که به‌جای `label` مقدار `heading` دارد، سرتیتر گروه است.
	 */
	items = [],
	/** جای بازشدن؛ همان مقادیر `Popover` وردپرس. */
	placement = 'bottom-start',
	variant = 'secondary',
	size = 'sm',
	disabled = false,
	/** پراپ‌های اضافه برای دکمهٔ باز/بسته. */
	toggleProps,
	popoverProps,
	className,
	/** محتوای دلخواه به‌جای `items` — برای منویی که ساختار غیرفهرستی دارد. */
	children,
	...props
} ) {
	return (
		<Dropdown
			{ ...props }
			className={ cx( 'rk-menu-wrap', className ) }
			popoverProps={ {
				placement,
				// فوکوس را `MenuPanel` خودش می‌گذارد — توضیحش آنجاست. اگر
				// وردپرس هم هم‌زمان دنبالش بگردد، دو تا با هم مسابقه می‌دهند
				// و برنده‌اش قابل پیش‌بینی نیست.
				focusOnMount: false,
				...popoverProps,
				className: cx( 'rk-menu-popover', popoverProps?.className ),
			} }
			renderToggle={ ( { isOpen, onToggle } ) => (
				<Button
					{ ...toggleProps }
					variant={ variant }
					size={ size }
					icon={ icon }
					disabled={ disabled }
					aria-haspopup="menu"
					aria-expanded={ isOpen }
					aria-label={ showLabel ? undefined : label }
					className={ cx(
						'rk-menu__toggle',
						isOpen && 'is-open',
						toggleProps?.className
					) }
					onClick={ onToggle }
				>
					{ showLabel ? label : null }
				</Button>
			) }
			renderContent={ ( { onClose } ) => (
				<MenuPanel label={ label } onKeyDown={ handleMenuKeys }>
					{ children ??
						items.map( ( item ) => (
							<Fragment key={ item.key }>
								{ item.separatorBefore && (
									<hr className="rk-menu__separator" />
								) }
								{ item.heading ? (
									<span
										className="rk-menu__heading"
										role="presentation"
									>
										{ item.heading }
									</span>
								) : (
									<MenuItem
										item={ item }
										onClose={ onClose }
									/>
								) }
							</Fragment>
						) ) }
				</MenuPanel>
			) }
		/>
	);
}
