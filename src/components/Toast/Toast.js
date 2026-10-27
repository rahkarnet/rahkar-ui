/**
 * Toast — پیام کوتاه شناور
 *
 * برای خبری که پس از یک کار می‌آید و جای ثابتی در صفحه ندارد: «ذخیره شد»،
 * «کپی شد»، «ذخیره نشد». خطایی که کاربر باید رویش کاری بکند جایش `Notice`
 * کنار همان فیلد است، نه اینجا — توست چند ثانیه بعد می‌رود.
 *
 * یک `ToastProvider` نزدیک ریشهٔ برنامه، و هرجا لازم شد `useToast()`:
 *
 *     const toast = useToast();
 *     toast( 'ذخیره شد' );
 *     toast( 'ذخیره نشد', { tone: 'error' } );
 *
 * ناحیهٔ اعلام همیشه در DOM هست، حتی وقتی خالی است. صفحه‌خوان فقط تغییرِ یک
 * ناحیهٔ `aria-live` را می‌خواند که از قبل وجود داشته؛ ناحیه‌ای که همراه
 * پیام ساخته شود اغلب اصلاً خوانده نمی‌شود.
 */

import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useRef,
	useState,
} from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import cx from '../../utils/cx';
import Icon from '../../icons/Icon';

const ToastContext = createContext( null );

const ICONS = {
	info: 'info',
	success: 'check',
	error: 'alert',
	warning: 'alert',
};

/** مدت پیش‌فرض نمایش. خطا بیشتر می‌ماند چون احتمالاً باید خوانده شود. */
const DURATION = { default: 3500, error: 7000 };

let uid = 0;

export function ToastProvider( { children, max = 3 } ) {
	const [ toasts, setToasts ] = useState( [] );
	const timers = useRef( new Map() );

	const dismiss = useCallback( ( id ) => {
		clearTimeout( timers.current.get( id ) );
		timers.current.delete( id );
		setToasts( ( list ) => list.filter( ( item ) => item.id !== id ) );
	}, [] );

	const show = useCallback(
		( message, { tone = 'success', duration } = {} ) => {
			const id = ++uid;
			const ms =
				duration ??
				( 'error' === tone ? DURATION.error : DURATION.default );

			setToasts( ( list ) =>
				[ ...list, { id, message, tone } ].slice( -max )
			);

			if ( ms > 0 ) {
				timers.current.set(
					id,
					setTimeout( () => dismiss( id ), ms )
				);
			}

			return id;
		},
		[ dismiss, max ]
	);

	useEffect( () => {
		const pending = timers.current;
		return () => pending.forEach( ( timer ) => clearTimeout( timer ) );
	}, [] );

	return (
		<ToastContext.Provider value={ show }>
			{ children }
			<div className="rk-toasts" role="status" aria-live="polite">
				{ toasts.map( ( item ) => (
					<div
						key={ item.id }
						className={ cx(
							'rk-toast',
							`rk-toast--${ item.tone }`
						) }
					>
						<Icon name={ ICONS[ item.tone ] || 'info' } size="sm" />
						<span className="rk-toast__message">
							{ item.message }
						</span>
						<button
							type="button"
							className="rk-toast__close"
							aria-label={ __( 'بستن', 'rahkar-ui' ) }
							onClick={ () => dismiss( item.id ) }
						>
							<Icon name="close" size="sm" />
						</button>
					</div>
				) ) }
			</div>
		</ToastContext.Provider>
	);
}

/**
 * تابع نمایش توست.
 *
 * بیرون از `ToastProvider` هم چیزی نمی‌شکند: پیام در کنسول می‌رود تا
 * فراموش‌کردن Provider در توسعه دیده شود، نه اینکه صفحه سفید شود.
 *
 * @return {Function} `( message, { tone, duration } ) => id`
 */
export function useToast() {
	const show = useContext( ToastContext );

	return (
		show ||
		( ( message ) => {
			// eslint-disable-next-line no-console
			console.warn(
				`rahkar-ui: useToast بیرون از ToastProvider — ${ message }`
			);
			return 0;
		} )
	);
}

export default ToastProvider;
