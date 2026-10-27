/**
 * DragDropProvider — ظرف بیرونی بوم
 *
 * تمام کاری که این کامپوننت می‌کند یک ترجمه است: dnd-kit رویدادهایش را با
 * شناسه‌های خام می‌دهد («active.id روی over.id رها شد»)، و مصرف‌کننده چیزی
 * می‌خواهد که بتواند رویش تصمیم بگیرد — «این آیتم از این ناحیه و این جایگاه،
 * رفت به آن ناحیه و آن جایگاه».
 *
 * برای این ترجمه باید بداند چه آیتمی کجاست. آن را از رجیستری می‌گیرد: هر
 * `SortableZone` خودش را ثبت می‌کند. سرِ هر رویداد درگ، یک نمای لحظه‌ای از
 * رجیستری ساخته می‌شود — چون رویدادهای درگ نادرند و نمای تازه همیشه درست
 * است، برخلاف نمایی که در state نگه داشته شود و عقب بیفتد.
 *
 * سه چیز که تصمیم نمی‌گیرد، چون معماری‌اند نه ظاهر:
 *   - داده کجا نگه داشته می‌شود (state، store، فرم)
 *   - ذخیره چطور کار می‌کند
 *   - تاریخچه (واگرد/ازنو) هست یا نیست
 *
 * `onMove` و `onAdd` فقط خبر می‌دهند؛ تغییر آرایه با مصرف‌کننده است. توابع
 * `moveWithin`، `insertAt` و `removeAt` همان چند خط تکراری را آماده دارند.
 */

import {
	DndContext,
	DragOverlay,
	KeyboardSensor,
	PointerSensor,
	closestCenter,
	pointerWithin,
	useSensor,
	useSensors,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import {
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from '@wordpress/element';
import { BuilderContext } from '../../context';
import {
	createAnnouncements,
	SCREEN_READER_INSTRUCTIONS,
} from '../../announcements';
import { isValidZoneId } from '../../utils';
import {
	DROP_ADD,
	DROP_MOVE,
	DROP_REMOVE,
	indexZones,
	resolveDrop,
	resolveTarget,
} from '../../resolveDrop';

/**
 * گزارش خطای ساختاری — چیزی که بیلد نمی‌شکند ولی در زمان اجرا در سکوت
 * خراب می‌شود: کلید تکراری، شناسهٔ ناحیهٔ نامعتبر.
 *
 * @param {string} message متن خطا.
 */
function warn( message ) {
	// eslint-disable-next-line no-console
	console.error( `rahkar-ui: ${ message }` );
}

/*
 * آستانهٔ حرکت پیش از آغاز درگ.
 *
 * بدون آن، کلیک روی دکمه‌های داخل آیتم (تنظیمات، حذف) به درگ تعبیر می‌شود و
 * دکمه هیچ‌وقت شلیک نمی‌کند. چهار پیکسل آن‌قدر کم است که کشیدن هنوز فوری
 * حس شود.
 */
const ACTIVATION_DISTANCE = 4;

/**
 * تشخیص برخورد برای چند ناحیه.
 *
 * `closestCenter` تنها، وقتی ناحیه‌ها کنار هم‌اند بد جواب می‌دهد: نشانگر
 * داخل ناحیهٔ درست است ولی مرکز آیتمی در ناحیهٔ بغلی نزدیک‌تر است. پس اول
 * `pointerWithin` که «نشانگر واقعاً داخل کدام است» را می‌گوید، و فقط وقتی
 * نشانگر داخل هیچ‌کدام نیست، `closestCenter` به‌عنوان جایگزین.
 *
 * @param {Object} args آرگومان‌های dnd-kit.
 * @return {Array} برخوردها.
 */
function collisionDetection( args ) {
	const within = pointerWithin( args );
	return within.length > 0 ? within : closestCenter( args );
}

export default function DragDropProvider( {
	/** `( { item, from, to } )` — جابه‌جایی داخل ناحیه یا بین ناحیه‌ها. */
	onMove,
	/** `( { item, from, to } )` — کشیده‌شده از یک ناحیهٔ `clone` (پالت). */
	onAdd,
	/** `( { item, from } )` — رها شده بیرون از هر ناحیه. */
	onRemove,
	/**
	 * `( { item, from, to } ) => boolean` — جلوی رهاکردن نامعتبر را می‌گیرد.
	 * برای بوم تودرتو: `! to.zone.startsWith( item.path )`.
	 */
	canDrop,
	/** `( item, zone ) => node` — چیزی که زیر نشانگر می‌آید. */
	renderOverlay,
	children,
} ) {
	const zonesRef = useRef( new Map() );
	const [ activeId, setActiveId ] = useState( null );
	const [ overZone, setOverZone ] = useState( null );

	const registerZone = useCallback( ( id, config ) => {
		if ( ! isValidZoneId( id ) ) {
			warn(
				`شناسهٔ ناحیهٔ «${ id }» نامعتبر است — نباید «::» داشته باشد.`
			);
			return;
		}
		zonesRef.current.set( id, config );
	}, [] );

	const unregisterZone = useCallback( ( id ) => {
		zonesRef.current.delete( id );
	}, [] );

	/*
	 * بیدارباش پس از پرشدن رجیستری.
	 *
	 * ناحیه‌ها در effect خودشان ثبت می‌شوند و effect بعد از رندر اجرا می‌شود.
	 * یعنی در اولین رندر، وقتی `BuilderItem` منوی «انتقال به» را می‌سازد،
	 * رجیستری هنوز خالی است — و چون هیچ state ای عوض نشده، رندر دوباره‌ای هم
	 * در کار نیست. نتیجه: منوی انتقال تا وقتی کاربر کار دیگری نکند خالی
	 * می‌ماند، بی‌هیچ خطایی. (همین یک بار در دمو اتفاق افتاد و گرفته شد.)
	 *
	 * ری‌اکت effect فرزندان را پیش از effect والد اجرا می‌کند، پس اینجا
	 * رجیستری حتماً کامل است. یک امضای ساده می‌سازیم و فقط وقتی عوض شده
	 * باشد state را تکان می‌دهیم — پس حلقه نمی‌شود: رندرِ بعدی همان امضا را
	 * می‌سازد و دیگر چیزی بالا نمی‌رود.
	 */
	const [ registryVersion, setRegistryVersion ] = useState( 0 );
	const signatureRef = useRef( '' );

	// بدون آرایهٔ وابستگی عمدی است — باید بعد از هر رندر امضا را بسنجد.
	// شرط برابری پایین همان چیزی است که جلوی حلقه را می‌گیرد.
	// eslint-disable-next-line react-hooks/exhaustive-deps
	useEffect( () => {
		const signature = [ ...zonesRef.current.values() ]
			.map(
				( zone ) =>
					`${ zone.id }:${ zone.group }:${ zone.clone ? 1 : 0 }:${
						zone.fullLabel
					}:${ zone.items.length }`
			)
			.join( '|' );

		if ( signature !== signatureRef.current ) {
			signatureRef.current = signature;
			setRegistryVersion( ( version ) => version + 1 );
		}
	} );

	/*
	 * نمای لحظه‌ای از رجیستری.
	 *
	 * سرِ هر رویداد درگ ساخته می‌شود و نه یک‌بار در state: رویدادهای درگ
	 * نادرند و نمای تازه همیشه درست است، برخلاف نمایی که ذخیره شود و از
	 * آخرین رندر عقب بیفتد.
	 */
	const snapshot = useCallback( () => {
		const list = Array.from( zonesRef.current.values() );
		return {
			list,
			index: indexZones( list, warn ),
			byId: new Map( list.map( ( zone ) => [ zone.id, zone ] ) ),
		};
	}, [] );

	/** توصیف یک شناسه برای اعلان صفحه‌خوان. */
	const describe = useCallback(
		( id ) => {
			if ( ! id ) {
				return null;
			}

			const { index, byId } = snapshot();
			const found = index.get( id );

			if ( found ) {
				return {
					label: found.zone.describeItem( found.item ),
					zoneLabel: found.zone.fullLabel,
					index: found.index,
					total: found.total,
				};
			}

			// شناسه مال یک ناحیه است، نه یک آیتم
			const zone = byId.get( id );
			if ( zone ) {
				return {
					label: zone.fullLabel || zone.label || id,
					zoneLabel: null,
					index: zone.items.length,
					total: zone.items.length,
				};
			}

			return null;
		},
		[ snapshot ]
	);

	const announcements = useMemo(
		() => createAnnouncements( describe ),
		[ describe ]
	);

	const sensors = useSensors(
		useSensor( PointerSensor, {
			activationConstraint: { distance: ACTIVATION_DISTANCE },
		} ),
		useSensor( KeyboardSensor, {
			coordinateGetter: sortableKeyboardCoordinates,
		} )
	);

	const handleDragStart = ( { active } ) => {
		setActiveId( active.id );
	};

	const handleDragOver = ( { over } ) => {
		const { index, byId } = snapshot();
		const target = resolveTarget( over?.id, index, byId );
		setOverZone( target ? target.zoneId : null );
	};

	const handleDragCancel = () => {
		setActiveId( null );
		setOverZone( null );
	};

	/*
	 * تمام قاعده‌های اعتبارسنجی در `resolveDrop` است، نه اینجا. این تابع
	 * فقط ترجمه می‌کند: نتیجهٔ تصمیم را به callback درستِ مصرف‌کننده می‌رساند.
	 */
	const handleDragEnd = ( { active, over } ) => {
		setActiveId( null );
		setOverZone( null );

		const result = resolveDrop( {
			zones: zonesRef.current.values(),
			activeId: active.id,
			overId: over?.id ?? null,
			canDrop,
			warn,
		} );

		switch ( result.type ) {
			case DROP_MOVE:
				onMove?.( result );
				break;
			case DROP_ADD:
				onAdd?.( result );
				break;
			case DROP_REMOVE:
				onRemove?.( result );
				break;
			default:
		}
	};

	/**
	 * گزینه‌های «انتقال» برای یک آیتم — همان راه دوم که `useMoveMenu`
	 * بیرون می‌دهد.
	 *
	 * چرا اینجا و نه در `SortableZone`: ناحیه فقط خودش را می‌شناسد. تنها
	 * جایی که فهرست کامل ناحیه‌ها هست همین رجیستری است.
	 *
	 * `canDrop` همان‌جا هم اعمال می‌شود، وگرنه منو مقصدی را پیشنهاد می‌داد
	 * که کشیدن به آن ممنوع است — و کاربر کیبورد راهی به جایی می‌برد که
	 * کاربر موس نمی‌تواند.
	 *
	 * @param {Object} options       آیتم جاری.
	 * @param {string} options.zone  ناحیهٔ فعلی.
	 * @param {number} options.index جایگاه فعلی.
	 * @param {Object} options.item  خود آیتم.
	 * @return {Array} گزینه‌های منو.
	 */
	const getMoveTargets = useCallback(
		( { zone, index, item } ) => {
			const source = zonesRef.current.get( zone );

			if ( ! source || source.clone ) {
				return [];
			}

			const from = { zone, index };
			const allowed = ( to ) =>
				! canDrop || canDrop( { item, from, to } );

			const options = [];

			const step = ( offset, label, icon ) => {
				const to = { zone, index: index + offset };
				if ( ! allowed( to ) ) {
					return;
				}
				options.push( {
					key: `step-${ offset }`,
					label,
					icon,
					onClick: () => onMove?.( { item, from, to } ),
				} );
			};

			if ( index > 0 ) {
				step( -1, 'یک پله بالاتر', 'arrow-up' );
			}
			if ( index < source.items.length - 1 ) {
				step( 1, 'یک پله پایین‌تر', 'arrow-down' );
			}

			const others = [ ...zonesRef.current.values() ].filter(
				( candidate ) =>
					candidate.id !== zone &&
					! candidate.clone &&
					candidate.group === source.group
			);

			let first = true;

			others.forEach( ( target ) => {
				const to = { zone: target.id, index: target.items.length };

				if ( ! allowed( to ) ) {
					return;
				}

				if ( first ) {
					options.push( {
						key: 'move-heading',
						heading: 'انتقال به',
						separatorBefore: options.length > 0,
					} );
					first = false;
				}

				options.push( {
					key: `move-${ target.id }`,
					label: target.fullLabel || target.label || target.id,
					onClick: () => onMove?.( { item, from, to } ),
				} );
			} );

			return options;
		},
		// eslint-disable-next-line react-hooks/exhaustive-deps
		[ canDrop, onMove, registryVersion ]
	);

	const contextValue = useMemo(
		() => ( {
			registerZone,
			unregisterZone,
			getMoveTargets,
			overZone,
			activeId,
		} ),
		[ registerZone, unregisterZone, getMoveTargets, overZone, activeId ]
	);

	/* آیتمی که زیر نشانگر کشیده می‌شود */
	const active = activeId ? snapshot().index.get( activeId ) : null;
	const overlay =
		active &&
		( renderOverlay
			? renderOverlay( active.item, active.zone )
			: active.zone.renderItem( active.item, {
					index: active.index,
					zone: active.zoneId,
					overlay: true,
			  } ) );

	return (
		<BuilderContext.Provider value={ contextValue }>
			<DndContext
				sensors={ sensors }
				collisionDetection={ collisionDetection }
				accessibility={ {
					announcements,
					screenReaderInstructions: SCREEN_READER_INSTRUCTIONS,
				} }
				onDragStart={ handleDragStart }
				onDragOver={ handleDragOver }
				onDragEnd={ handleDragEnd }
				onDragCancel={ handleDragCancel }
			>
				{ children }

				<DragOverlay className="rk-drag-overlay" dropAnimation={ null }>
					{ overlay }
				</DragOverlay>
			</DndContext>
		</BuilderContext.Provider>
	);
}
