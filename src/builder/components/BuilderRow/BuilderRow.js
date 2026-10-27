/**
 * BuilderRow — سطر بوم
 *
 * روی `Panel` سوار نشده و این تصمیم عمدی است. در README نوشته‌ایم `Panel`
 * آکاردئونی نیست، چون تنظیمات نباید پشت یک کلیک اضافه قایم شود. سطر بوم
 * دقیقاً برعکس است: وقتی شش سطر داری، جمع‌شدن سطرهایی که با آن‌ها کار نداری
 * همان چیزی است که بوم را قابل استفاده نگه می‌دارد.
 *
 * دو حالتِ جدا که با هم اشتباه می‌شوند:
 *
 *   جمع‌شده  — فقط نمایش. سطر رندر می‌شود، تو فعلاً نمی‌خواهی ببینی‌اش.
 *   غیرفعال  — سطر اصلاً رندر نمی‌شود. یک تصمیم واقعی دربارهٔ خروجی.
 *
 * پس سطر غیرفعال کم‌رنگ می‌شود ولی محتوایش دست‌نخورده و قابل ویرایش می‌ماند:
 * چیدن یک سطر پیش از روشن‌کردنش کار متداولی است.
 */

import { useMemo, useState } from '@wordpress/element';
import { Badge, DropdownMenu, Icon, Toggle, cx } from 'rahkar-ui';
import { BuilderRowContext } from '../../context';

let uid = 0;
const nextId = () => `rk-brow-${ ++uid }`;

export default function BuilderRow( {
	title,
	description,
	/** سطر رندر می‌شود یا نه. اگر ندهید، اصلاً سوییچی نشان داده نمی‌شود. */
	enabled,
	onToggle,
	/**
	 * جمع‌شدگی. اگر ندهید خودِ کامپوننت نگهش می‌دارد؛ اگر بدهید، کنترلش با
	 * شماست — برای وقتی که «همه را جمع کن» در نوار ابزار دارید.
	 */
	collapsed,
	onCollapse,
	defaultCollapsed = false,
	collapsible = true,
	/** گزینه‌های منوی سطر — همان شکل `items` در `DropdownMenu`. */
	menu,
	/** محتوای گوشهٔ سربرگ، پیش از سوییچ و منو. */
	aside,
	/** `{ text, variant }` کنار عنوان. */
	badge,
	id,
	className,
	children,
	...props
} ) {
	const [ selfCollapsed, setSelfCollapsed ] = useState( defaultCollapsed );

	const isControlled = undefined !== collapsed;
	const isCollapsed =
		collapsible && ( isControlled ? collapsed : selfCollapsed );

	const bodyId = ( id || nextId() ) + '-body';

	const toggleCollapse = () => {
		if ( ! isControlled ) {
			setSelfCollapsed( ! selfCollapsed );
		}
		onCollapse?.( ! isCollapsed );
	};

	// ناحیه‌های داخل این سطر نامشان را با نام سطر یکتا می‌کنند.
	const rowContext = useMemo( () => ( { label: title } ), [ title ] );

	const heading = (
		<span className="rk-brow__heading">
			<span className="rk-brow__title">{ title }</span>
			{ description && (
				<span className="rk-brow__description">{ description }</span>
			) }
		</span>
	);

	return (
		<section
			{ ...props }
			id={ id }
			className={ cx(
				'rk-brow',
				{
					'is-collapsed': isCollapsed,
					'is-disabled': false === enabled,
				},
				className
			) }
		>
			<header className="rk-brow__header">
				{ collapsible ? (
					<button
						type="button"
						className="rk-brow__trigger"
						aria-expanded={ ! isCollapsed }
						aria-controls={ bodyId }
						onClick={ toggleCollapse }
					>
						<Icon
							name="chevron-down"
							size="sm"
							className="rk-brow__chevron"
						/>
						{ heading }
					</button>
				) : (
					<span className="rk-brow__trigger">{ heading }</span>
				) }

				<span className="rk-brow__aside">
					{ badge && (
						<Badge variant={ badge.variant } size="sm">
							{ badge.text }
						</Badge>
					) }

					{ aside }

					{ undefined !== enabled && (
						<Toggle
							checked={ enabled }
							onChange={ onToggle }
							label="فعال"
						/>
					) }

					{ menu?.length > 0 && (
						<DropdownMenu
							size="sm"
							label={ `عملیات ${ title }` }
							items={ menu }
						/>
					) }
				</span>
			</header>

			{ /*
			   `hidden` و نه حذف از درخت: ناحیه‌های داخل سطر در رجیستری
			   بیلدر ثبت شده‌اند. اگر با جمع‌شدن unmount شوند، از رجیستری
			   می‌افتند و کشیدن به سطر جمع‌شده — و منوی «انتقال به» — بی‌صدا
			   از کار می‌افتد.
			*/ }
			<div id={ bodyId } className="rk-brow__body" hidden={ isCollapsed }>
				<BuilderRowContext.Provider value={ rowContext }>
					{ children }
				</BuilderRowContext.Provider>
			</div>
		</section>
	);
}
