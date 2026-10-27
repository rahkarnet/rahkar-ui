/**
 * SortableZone — ناحیهٔ رهاکردن
 *
 * هم ظرف مرتب‌سازی است هم هدف رهاکردن. `DropZone` جدایی وجود ندارد: ناحیهٔ
 * خالی حالتی از همین است، نه کامپوننتی دیگر — یک کامپوننت کمتر و یک حالت
 * ناسازگار کمتر.
 *
 * چرا `items` + `renderItem` و نه `children`: هسته برای ترتیب‌دهی به آرایهٔ
 * شناسه‌ها نیاز دارد. اگر هم آرایه می‌گرفتیم هم children، این دو می‌توانستند
 * از هم جدا بیفتند — و نتیجه‌اش آیتمی است که دیده می‌شود ولی جابه‌جا نمی‌شود،
 * بی‌هیچ خطایی.
 *
 * تودرتویی از همین‌جا می‌آید و کد جداگانه‌ای ندارد: `renderItem` می‌تواند
 * خودش یک `SortableZone` دیگر برگرداند. هسته چیزی دربارهٔ عمق نمی‌داند؛
 * جلوگیری از رهاکردن نامعتبر کار `canDrop` روی `DragDropProvider` است.
 */

import { useDroppable } from '@dnd-kit/core';
import {
	SortableContext,
	horizontalListSortingStrategy,
	verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { useContext, useEffect, useMemo } from '@wordpress/element';
import { cx } from 'rahkar-ui';
import { BuilderRowContext, useBuilderContext } from '../../context';
import { dndId } from '../../utils';
import SortableItem from '../SortableItem';

/**
 * نام پیش‌فرض آیتم برای صفحه‌خوان، وقتی مصرف‌کننده چیزی نگفته.
 *
 * @param {Object} item آیتم.
 * @return {string} نامی که خوانده می‌شود.
 */
const defaultDescribeItem = ( item ) => item.label || String( item.key );

export default function SortableZone( {
	id,
	/** نام ناحیه — هم دیده می‌شود هم در اعلان صفحه‌خوان خوانده می‌شود. */
	label,
	/** `[ { key, ... } ]` — `key` باید داخل همین ناحیه یکتا باشد. */
	items = [],
	/** `( item, { index, zone, overlay } ) => node` */
	renderItem,
	/**
	 * ناحیه‌ها فقط با هم‌گروه‌های خودشان آیتم رد و بدل می‌کنند. پالت سربرگ و
	 * ناحیه‌های سربرگ یک گروه‌اند؛ یک بوم دیگر در همان صفحه، گروه دیگر.
	 */
	group = 'default',
	/** پالت: کشیدن از این ناحیه کپی می‌سازد و اصل سر جایش می‌ماند. */
	clone = false,
	/** آیتم دستگیرهٔ جدا دارد یا کل آیتم کشیده می‌شود. */
	handle = true,
	direction = 'vertical',
	/** متن ناحیهٔ خالی. */
	placeholder = 'اینجا رها کنید',
	/** نام‌دهی آیتم برای صفحه‌خوان، اگر `item.label` کافی نیست. */
	describeItem = defaultDescribeItem,
	disabled = false,
	className,
	children,
	...props
} ) {
	const builder = useBuilderContext();
	const row = useContext( BuilderRowContext );
	const { setNodeRef } = useDroppable( { id, disabled } );

	/*
	 * نام کاملِ ناحیه — چیزی که در منوی «انتقال به» و در اعلان صفحه‌خوان
	 * خوانده می‌شود. «وسط» به‌تنهایی در بومی با دو سطر، دو معنا دارد.
	 */
	const fullLabel =
		row?.label && label ? `${ row.label } › ${ label }` : label || id;

	const ids = useMemo(
		() => items.map( ( item ) => dndId( id, item.key ) ),
		[ id, items ]
	);

	/*
	 * ثبت در رجیستری روی هر رندر — چون `items` با هر تغییر عوض می‌شود و
	 * رجیستری باید تازه بماند. حذف فقط هنگام unmount، وگرنه ناحیه‌ای که فقط
	 * دوباره رندر شده، وسط یک درگ از رجیستری می‌افتد.
	 */
	useEffect( () => {
		builder?.registerZone( id, {
			id,
			label,
			fullLabel,
			items,
			group,
			clone,
			handle,
			renderItem,
			describeItem,
		} );
	} );

	useEffect( () => {
		return () => builder?.unregisterZone( id );
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [ id ] );

	const isEmpty = 0 === items.length;
	const isTarget = builder?.overZone === id;

	return (
		<SortableContext
			id={ id }
			items={ ids }
			strategy={
				'horizontal' === direction
					? horizontalListSortingStrategy
					: verticalListSortingStrategy
			}
			disabled={ disabled }
		>
			<div
				{ ...props }
				ref={ setNodeRef }
				className={ cx(
					'rk-zone',
					`rk-zone--${ direction }`,
					{
						'rk-zone--clone': clone,
						'is-empty': isEmpty,
						'is-target': isTarget,
					},
					className
				) }
			>
				{ label && <span className="rk-zone__label">{ label }</span> }

				<ul className="rk-zone__items">
					{ items.map( ( item, index ) => (
						<SortableItem
							key={ item.key }
							id={ dndId( id, item.key ) }
							handle={ handle }
							disabled={ disabled }
							zone={ id }
							index={ index }
							item={ item }
						>
							{ renderItem( item, { index, zone: id } ) }
						</SortableItem>
					) ) }
				</ul>

				{ isEmpty && (
					<span className="rk-zone__placeholder">
						{ placeholder }
					</span>
				) }

				{ children }
			</div>
		</SortableContext>
	);
}
