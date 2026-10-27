/**
 * SortableItem — پوشش یک آیتم مرتب‌شونده
 *
 * مصرف‌کننده معمولاً این را مستقیم صدا نمی‌زند؛ `SortableZone` خودش دور هر
 * آیتم می‌پیچدش. جدا نگه داشته شده چون بوم تودرتو (صفحه‌محصول‌ساز) لازم دارد
 * آیتمی بسازد که خودش داخلش یک ناحیهٔ دیگر دارد.
 *
 * پراپ‌های دستگیره از راه context می‌روند نه پراپ. دلیلش فاصله است:
 * دستگیره چند لایه پایین‌تر، داخل `BuilderItem` است، و پاس‌دادن دستی یعنی هر
 * کامپوننت میانی باید پراپی را حمل کند که به خودش ربطی ندارد.
 */

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useMemo } from '@wordpress/element';
import { cx } from 'rahkar-ui';
import { SortableItemContext } from '../../context';

export default function SortableItem( {
	id,
	/** دستگیرهٔ جدا دارد یا کل آیتم کشیده می‌شود. */
	handle = true,
	/** ناحیه، جایگاه و خودِ آیتم — برای منوی «انتقال به». */
	zone,
	index = -1,
	item = null,
	disabled = false,
	className,
	children,
	...props
} ) {
	const {
		attributes,
		listeners,
		setNodeRef,
		setActivatorNodeRef,
		transform,
		transition,
		isDragging,
	} = useSortable( { id, disabled } );

	const value = useMemo(
		() => ( {
			handleProps: {
				ref: setActivatorNodeRef,
				...attributes,
				...listeners,
			},
			isDragging,
			hasHandle: handle && ! disabled,
			zone,
			index,
			item,
		} ),
		[
			setActivatorNodeRef,
			attributes,
			listeners,
			isDragging,
			handle,
			disabled,
			zone,
			index,
			item,
		]
	);

	/*
	 * `CSS.Translate` و نه `CSS.Transform`: دومی مقیاس را هم در transform
	 * می‌گذارد و آیتمی که عرضش با مقصد فرق دارد، وسط کشیدن کشیده و له
	 * می‌شود. اینجا فقط جابه‌جایی لازم است.
	 */
	const style = {
		transform: CSS.Translate.toString( transform ),
		transition,
	};

	// وقتی دستگیرهٔ جدا نیست، خود آیتم کشیدنی است.
	const dragProps = handle || disabled ? {} : { ...attributes, ...listeners };

	return (
		<SortableItemContext.Provider value={ value }>
			<li
				{ ...props }
				{ ...dragProps }
				ref={ setNodeRef }
				style={ style }
				className={ cx(
					'rk-sortable',
					isDragging && 'is-dragging',
					! handle && ! disabled && 'rk-sortable--grabbable',
					className
				) }
			>
				{ children }
			</li>
		</SortableItemContext.Provider>
	);
}
