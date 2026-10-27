/**
 * سربرگ‌ساز نمایشی.
 *
 * هدفش آزمودن خودِ کامپوننت‌هاست، نه ساختن یک محصول: اگر چیزی در طراحی
 * `DragDropProvider` یا `SortableZone` اشتباه باشد، اینجا بیرون می‌زند —
 * همان‌طور که فاز ۳ قرار است برای تم واقعی همین کار را بکند.
 *
 * تمام وضعیت اینجاست و نه در کامپوننت‌های بیلدر. این عمدی است و در
 * `BUILDER.md` هم نوشته شده: بیلدر خبر می‌دهد، مصرف‌کننده تصمیم می‌گیرد.
 */

import { useCallback, useMemo, useState } from '@wordpress/element';
import {
	Badge,
	Button,
	FormRow,
	Notice,
	Panel,
	SegmentedControl,
	TextField,
	Toggle,
} from 'rahkar-ui';
import {
	BuilderItem,
	BuilderLayout,
	BuilderRow,
	DragDropProvider,
	SaveBar,
	SortableZone,
	insertAt,
	moveWithin,
	removeAt,
} from '../../src/builder';
import { INITIAL, ROWS, WIDGETS, freeKey, zoneId } from './config';

/**
 * ناحیه را از شناسه‌اش پیدا می‌کند: «main.start» → `[ 'main', 'start' ]`.
 * @param id
 */
const split = ( id ) => id.split( '.' );

export default function HeaderBuilder() {
	const [ config, setConfig ] = useState( INITIAL );
	const [ saved, setSaved ] = useState( INITIAL );
	const [ selected, setSelected ] = useState( null );
	const [ status, setStatus ] = useState( null );
	const [ isBusy, setBusy ] = useState( false );
	const [ log, setLog ] = useState( [] );

	const dirty = config !== saved;

	const note = ( text ) =>
		setLog( ( prev ) => [ text, ...prev ].slice( 0, 6 ) );

	/** آیتم‌های یک ناحیه. */
	const itemsOf = useCallback(
		( id ) => {
			const [ row, zone ] = split( id );
			return config[ row ]?.zones[ zone ] ?? [];
		},
		[ config ]
	);

	/**
	 * جایگزینی آیتم‌های یک ناحیه.
	 * @param draft
	 * @param id
	 * @param items
	 */
	const setZone = ( draft, id, items ) => {
		const [ row, zone ] = split( id );
		draft[ row ] = {
			...draft[ row ],
			zones: { ...draft[ row ].zones, [ zone ]: items },
		};
	};

	const onMove = useCallback( ( { item, from, to } ) => {
		setConfig( ( prev ) => {
			const draft = { ...prev };

			if ( from.zone === to.zone ) {
				setZone(
					draft,
					from.zone,
					moveWithin(
						prev[ split( from.zone )[ 0 ] ].zones[
							split( from.zone )[ 1 ]
						],
						from.index,
						to.index
					)
				);
			} else {
				const source =
					prev[ split( from.zone )[ 0 ] ].zones[
						split( from.zone )[ 1 ]
					];
				const target =
					prev[ split( to.zone )[ 0 ] ].zones[
						split( to.zone )[ 1 ]
					];

				setZone( draft, from.zone, removeAt( source, from.index ) );

				// ناحیهٔ مقصد ممکن است همین کلید را داشته باشد
				const moved = {
					...item,
					key: freeKey( target, item.key ),
				};
				setZone( draft, to.zone, insertAt( target, moved, to.index ) );
			}

			return draft;
		} );

		note( `جابه‌جایی «${ item.label }» → ${ to.zone } [${ to.index }]` );
	}, [] );

	const onAdd = useCallback( ( { item, to } ) => {
		setConfig( ( prev ) => {
			const draft = { ...prev };
			const [ row, zone ] = split( to.zone );
			const target = prev[ row ].zones[ zone ];

			setZone(
				draft,
				to.zone,
				insertAt(
					target,
					{ ...item, key: freeKey( target, item.key ) },
					to.index
				)
			);
			return draft;
		} );

		note( `افزودن «${ item.label }» → ${ to.zone }` );
	}, [] );

	const onRemove = useCallback( ( { item, from } ) => {
		note( `«${ item.label }» بیرون از ناحیه رها شد — دست‌نخورده ماند` );
	}, [] );

	/**
	 * حذف صریح با دکمهٔ ×
	 * @param id
	 * @param index
	 * @param item
	 */
	const remove = ( id, index, item ) => {
		setConfig( ( prev ) => {
			const draft = { ...prev };
			const [ row, zone ] = split( id );
			setZone( draft, id, removeAt( prev[ row ].zones[ zone ], index ) );
			return draft;
		} );
		if ( selected?.key === item.key ) {
			setSelected( null );
		}
		note( `حذف «${ item.label }»` );
	};

	const toggleRow = ( rowId, enabled ) =>
		setConfig( ( prev ) => ( {
			...prev,
			[ rowId ]: { ...prev[ rowId ], enabled },
		} ) );

	const clearRow = ( rowId ) =>
		setConfig( ( prev ) => ( {
			...prev,
			[ rowId ]: {
				...prev[ rowId ],
				zones: Object.fromEntries(
					Object.keys( prev[ rowId ].zones ).map( ( z ) => [ z, [] ] )
				),
			},
		} ) );

	const save = () => {
		setBusy( true );
		setStatus( null );
		// در پلاگین واقعی همین‌جا یک fetch به نقطهٔ پایانی REST می‌رود.
		setTimeout( () => {
			setSaved( config );
			setBusy( false );
			setStatus( { tone: 'success', text: 'ذخیره شد.' } );
		}, 700 );
	};

	const palette = useMemo(
		() => (
			<Panel title="ویجت‌ها" icon="package">
				<SortableZone
					id="palette"
					clone
					items={ WIDGETS }
					placeholder="—"
					renderItem={ ( item ) => (
						<BuilderItem
							compact
							icon={ item.icon }
							label={ item.label }
						/>
					) }
				/>
				<p className="demo-app__hint">
					یک ویجت می‌تواند چندبار در ناحیه‌های مختلف قرار بگیرد.
				</p>
			</Panel>
		),
		[]
	);

	const inspector = selected && (
		<>
			<Notice status="info">
				این فیلدها ساختگی‌اند. کشوی واقعی تنظیمات ویجت در فاز ۴ می‌آید.
			</Notice>

			<FormRow label="برچسب">
				<TextField value={ selected.label } onChange={ () => {} } />
			</FormRow>

			<FormRow label="ترازبندی">
				<SegmentedControl
					label="ترازبندی"
					value="start"
					onChange={ () => {} }
					options={ [
						{ value: 'start', label: 'راست' },
						{ value: 'center', label: 'وسط' },
						{ value: 'end', label: 'چپ' },
					] }
				/>
			</FormRow>

			<FormRow label="در موبایل">
				<Toggle checked onChange={ () => {} } label="نمایش داده شود" />
			</FormRow>
		</>
	);

	return (
		<DragDropProvider
			onMove={ onMove }
			onAdd={ onAdd }
			onRemove={ onRemove }
		>
			<BuilderLayout
				palette={ palette }
				inspector={ inspector }
				inspectorOpen={ !! selected }
				inspectorTitle={
					selected ? `تنظیمات ${ selected.label }` : 'تنظیمات'
				}
				onInspectorClose={ () => setSelected( null ) }
			>
				{ ROWS.map( ( row ) => (
					<BuilderRow
						key={ row.id }
						title={ row.title }
						description={ row.description }
						enabled={ config[ row.id ].enabled }
						onToggle={ ( value ) => toggleRow( row.id, value ) }
						badge={
							config[ row.id ].enabled
								? undefined
								: { text: 'رندر نمی‌شود' }
						}
						menu={ [
							{
								key: 'clear',
								label: 'خالی‌کردن سطر',
								icon: 'trash',
								destructive: true,
								onClick: () => clearRow( row.id ),
							},
						] }
					>
						<div className="demo-app__zones">
							{ row.zones.map( ( zone ) => {
								const id = zoneId( row.id, zone.id );

								return (
									<SortableZone
										key={ id }
										id={ id }
										label={ zone.label }
										items={ itemsOf( id ) }
										renderItem={ ( item, meta ) => (
											<BuilderItem
												icon={ item.icon }
												label={ item.label }
												selected={
													selected?.key === item.key
												}
												onSelect={ () =>
													setSelected( item )
												}
												onSettings={ () =>
													setSelected( item )
												}
												onRemove={ () =>
													remove(
														id,
														meta.index,
														item
													)
												}
											/>
										) }
									/>
								);
							} ) }
						</div>
					</BuilderRow>
				) ) }

				<SaveBar
					dirty={ dirty }
					isBusy={ isBusy }
					status={ status?.text }
					statusTone={ status?.tone }
					onSave={ save }
					onDiscard={ () => {
						setConfig( saved );
						setStatus( null );
					} }
				/>

				<Panel
					title="رویدادها"
					description="هر بار که بیلدر خبر می‌دهد، یک سطر اینجا اضافه می‌شود."
					icon="chart"
				>
					{ log.length ? (
						<ul className="demo-app__log">
							{ log.map( ( line, i ) => (
								<li key={ i }>
									<Badge size="sm">{ line }</Badge>
								</li>
							) ) }
						</ul>
					) : (
						<p className="demo-app__hint">
							یک ویجت را بکشید، یا با Tab روی دستگیره بروید و کلید
							فاصله را بزنید.
						</p>
					) }
				</Panel>

				<p className="demo-app__hint">
					<Button
						variant="secondary"
						size="sm"
						onClick={ () => setSelected( null ) }
						disabled={ ! selected }
					>
						بستن بازرس
					</Button>
				</p>
			</BuilderLayout>
		</DragDropProvider>
	);
}
