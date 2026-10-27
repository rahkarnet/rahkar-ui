/**
 * Repeater — فهرست ردیف‌های قابل‌ویرایش و مرتب‌شونده
 *
 * گزینه‌های یک فیلد انتخابی، شبکه‌های اجتماعی، ردیف‌های تماس: هرجا کاربر
 * باید چند ردیف هم‌شکل بسازد، ترتیبشان را عوض کند و یکی را بردارد.
 *
 * محتوای هر ردیف را مصرف‌کننده می‌دهد (`renderItem`)؛ Repeater فقط پوسته
 * است — دستگیره، دکمهٔ حذف و دکمهٔ افزودن. این همان مرزی است که `BUILDER.md`
 * کشیده: شکل داده و معنای ردیف مال پلاگین است، نه دیزاین سیستم.
 *
 * DragDropProvider خودش را دارد و به بوم بیرونی وصل نیست. ردیف یک فهرست
 * گزینه نباید بشود به ناحیه‌ای از بوم کشید، و با Provider جدا، dnd-kit هم
 * تداخلی بین این دو نمی‌بیند.
 *
 * جابه‌جایی با صفحه‌کلید از خود dnd-kit می‌آید: روی دستگیره Space، بعد کلید
 * جهت، بعد Space. اعلان صفحه‌خوان همان اعلان‌های بوم است.
 */

import { useRef } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { Button, Icon, cx } from 'rahkar-ui';
import { useDragHandle } from '../../context';
import { moveWithin } from '../../utils';
import DragDropProvider from '../DragDropProvider';
import SortableZone from '../SortableZone';

let uid = 0;

/**
 * یک ردیف — جدا شده چون `useDragHandle` باید داخل `SortableItem` صدا شود.
 *
 * @param {Object}   props          پراپ‌ها.
 * @param {string}   props.label    نام ردیف برای دستگیره و دکمهٔ حذف.
 * @param {boolean}  props.canMove  دستگیره نشان داده شود.
 * @param {Function} props.onRemove حذف ردیف، یا هیچ اگر حذف مجاز نیست.
 * @param {Object}   props.children محتوای ردیف.
 * @return {JSX.Element} ردیف.
 */
function RepeaterRow( { label, canMove, onRemove, children } ) {
	const { handleProps, isDragging } = useDragHandle();

	return (
		<div
			className={ cx( 'rk-repeater__row', isDragging && 'is-dragging' ) }
		>
			{ canMove && (
				<span
					{ ...handleProps }
					className="rk-repeater__grip"
					aria-label={ `${ __(
						'جابه‌جایی',
						'rahkar-ui'
					) } ${ label }` }
				>
					<Icon name="grip" size="sm" />
				</span>
			) }

			<div className="rk-repeater__body">{ children }</div>

			{ onRemove && (
				<button
					type="button"
					className="rk-repeater__remove"
					aria-label={ `${ __( 'حذف', 'rahkar-ui' ) } ${ label }` }
					onClick={ onRemove }
				>
					<Icon name="trash" size="sm" />
				</button>
			) }
		</div>
	);
}

/**
 * نام پیش‌فرض ردیف: «ردیف ۱»، «ردیف ۲»…
 *
 * @param {Object} item  ردیف.
 * @param {number} index جایگاه.
 * @return {string} نام.
 */
function defaultItemLabel( item, index ) {
	return `${ __( 'ردیف', 'rahkar-ui' ) } ${ index + 1 }`;
}

export default function Repeater( {
	/** نام فهرست — هم دیده می‌شود هم صفحه‌خوان می‌خواند. */
	label,
	/** `[ { key, ... } ]` — `key` یکتا و پایدار، نه اندیس. */
	items = [],
	/** `( nextItems ) => void` — هر افزودن، حذف، جابه‌جایی یا ویرایش. */
	onChange,
	/** `( item, { index, update } ) => node` — `update( patch )` ادغام می‌کند. */
	renderItem,
	/** `( items ) => item` — ردیف تازه. بدون آن دکمهٔ افزودن نیست. */
	createItem,
	/** `( item, index ) => string` — نام هر ردیف برای صفحه‌خوان. */
	itemLabel = defaultItemLabel,
	addLabel = __( 'افزودن', 'rahkar-ui' ),
	/** کمتر از این، دکمهٔ حذف نیست. */
	min = 0,
	/** بیشتر از این، دکمهٔ افزودن نیست. */
	max = Infinity,
	sortable = true,
	emptyText = __( 'هنوز ردیفی نیست.', 'rahkar-ui' ),
	className,
} ) {
	const zoneId = useRef( `rk-repeater-${ ++uid }` ).current;

	const update = ( index, patch ) =>
		onChange?.(
			items.map( ( item, i ) =>
				i === index ? { ...item, ...patch } : item
			)
		);

	const remove = ( index ) =>
		onChange?.( items.filter( ( _, i ) => i !== index ) );

	const onMove = ( { from, to } ) => {
		if ( from.zone === zoneId && to.zone === zoneId ) {
			onChange?.( moveWithin( items, from.index, to.index ) );
		}
	};

	const canAdd = createItem && items.length < max;
	const canRemove = items.length > min;
	const canMove = sortable && items.length > 1;

	return (
		<div className={ cx( 'rk-repeater', className ) }>
			{ 0 === items.length ? (
				<p className="rk-repeater__empty">{ emptyText }</p>
			) : (
				<DragDropProvider onMove={ onMove }>
					<SortableZone
						id={ zoneId }
						aria-label={ label }
						items={ items }
						group={ zoneId }
						handle
						disabled={ ! canMove }
						describeItem={ ( item ) =>
							itemLabel( item, items.indexOf( item ) )
						}
						renderItem={ ( item, { index, overlay } ) => (
							<RepeaterRow
								label={ itemLabel( item, index ) }
								canMove={ canMove }
								onRemove={
									canRemove && ! overlay
										? () => remove( index )
										: null
								}
							>
								{ renderItem( item, {
									index,
									update: ( patch ) => update( index, patch ),
								} ) }
							</RepeaterRow>
						) }
					/>
				</DragDropProvider>
			) }

			{ canAdd && (
				<Button
					variant="secondary"
					size="sm"
					icon="plus"
					className="rk-repeater__add"
					onClick={ () =>
						onChange?.( [ ...items, createItem( items ) ] )
					}
				>
					{ addLabel }
				</Button>
			) }
		</div>
	);
}
