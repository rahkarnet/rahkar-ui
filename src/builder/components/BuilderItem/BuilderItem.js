/**
 * BuilderItem — چیپ ویجت روی بوم
 *
 * اتم تکرارشوندهٔ کل سیستم: هم در پالت است، هم در ناحیه‌های بوم، هم بعدتر
 * داخل `Repeater`. پس هر چیزی که فقط به سربرگ ربط دارد — اینکه «لوگو» چیست
 * یا چه تنظیماتی دارد — عمداً اینجا نیست.
 *
 * چیدمان: دستگیره در یک سو، عملیات در سوی دیگر، و بین آن‌ها بدنه‌ای که خودش
 * دکمهٔ انتخاب است.
 *
 * چرا بدنه `<button>` است و نه `<div onClick>`: با div، کاربر کیبورد هیچ
 * راهی برای انتخاب ویجت ندارد و صفحه‌خوان هم نمی‌فهمد این چیز کلیک‌شدنی است.
 * اگر `onSelect` ندهید، اصلاً دکمه نمی‌شود — نه دکمه‌ای که کاری نمی‌کند.
 */

import { Badge, Button, DropdownMenu, Icon, Tooltip, cx } from 'rahkar-ui';
import { useDragHandle, useMoveMenu } from '../../context';

export default function BuilderItem( {
	icon,
	label,
	/** توضیح ریز زیر برچسب — مثلاً نام منوی انتخاب‌شده. */
	description,
	/** `{ text, variant }` — به `Badge` پاس می‌شود. */
	badge,
	/** ویجت موقتاً خاموش است: دیده می‌شود ولی رندر نمی‌شود. */
	hidden = false,
	selected = false,
	/** انتخاب ویجت — بدنه را دکمه می‌کند. */
	onSelect,
	/** باز کردن تنظیمات ویجت. */
	onSettings,
	onRemove,
	/** گزینه‌های منوی سه‌نقطه — همان شکل `items` در `DropdownMenu`. */
	menu,
	/**
	 * گزینه‌های «یک پله بالاتر / انتقال به…» خودکار به منو اضافه شوند.
	 *
	 * پیش‌فرض روشن است و باید بماند: این تنها راهی است که کاربر کیبورد
	 * می‌تواند ویجتی را بین ناحیه‌ها ببرد. خاموشش کنید فقط اگر خودتان راه
	 * دیگری گذاشته‌اید.
	 */
	moveMenu = true,
	compact = false,
	className,
	children,
	...props
} ) {
	const { handleProps, isDragging, hasHandle } = useDragHandle();
	const moveOptions = useMoveMenu();

	const autoMove = moveMenu ? moveOptions : [];

	/*
	 * گزینه‌های خودِ مصرف‌کننده بعد از گزینه‌های انتقال می‌آیند و با یک
	 * جداکننده از آن‌ها فاصله می‌گیرند — مگر اینکه خودش جداکننده خواسته باشد.
	 */
	const menuItems =
		autoMove.length && menu?.length
			? [
					...autoMove,
					{ ...menu[ 0 ], separatorBefore: true },
					...menu.slice( 1 ),
			  ]
			: autoMove.concat( menu || [] );

	const body = (
		<>
			{ icon && <Icon name={ icon } className="rk-bitem__icon" /> }
			<span className="rk-bitem__text">
				<span className="rk-bitem__label">{ label }</span>
				{ description && (
					<span className="rk-bitem__description">
						{ description }
					</span>
				) }
			</span>
		</>
	);

	return (
		<div
			{ ...props }
			className={ cx(
				'rk-bitem',
				{
					'rk-bitem--compact': compact,
					'is-hidden': hidden,
					'is-selected': selected,
					'is-dragging': isDragging,
				},
				className
			) }
		>
			{ hasHandle && (
				<span
					{ ...handleProps }
					className="rk-bitem__grip"
					aria-label={ `جابه‌جایی ${ label }` }
				>
					<Icon name="grip" size="sm" />
				</span>
			) }

			{ onSelect ? (
				<button
					type="button"
					className="rk-bitem__main"
					aria-pressed={ selected }
					onClick={ onSelect }
				>
					{ body }
				</button>
			) : (
				<span className="rk-bitem__main">{ body }</span>
			) }

			{ badge && (
				<Badge variant={ badge.variant } size="sm">
					{ badge.text }
				</Badge>
			) }

			{ hidden && (
				<Tooltip text="این ویجت رندر نمی‌شود">
					<Icon
						name="eye-off"
						size="sm"
						className="rk-bitem__hidden-glyph"
						label="پنهان"
					/>
				</Tooltip>
			) }

			{ ( onSettings || onRemove || menuItems.length > 0 ) && (
				<span className="rk-bitem__actions">
					{ onSettings && (
						<Tooltip text="تنظیمات">
							<Button
								size="sm"
								icon="settings"
								aria-label={ `تنظیمات ${ label }` }
								onClick={ onSettings }
							/>
						</Tooltip>
					) }

					{ menuItems.length > 0 && (
						<DropdownMenu
							size="sm"
							label={ `عملیات ${ label }` }
							items={ menuItems }
						/>
					) }

					{ onRemove && (
						<Tooltip text="حذف">
							<Button
								size="sm"
								icon="close"
								aria-label={ `حذف ${ label }` }
								onClick={ onRemove }
							/>
						</Tooltip>
					) }
				</span>
			) }

			{ children }
		</div>
	);
}
