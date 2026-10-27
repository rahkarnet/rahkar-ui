/**
 * آزمون منوی «انتقال به» — رندر واقعی، نه فراخوانی تابع.
 *
 * چرا این یکی برخلاف بقیه ری‌اکت را واقعاً رندر می‌کند: باگی که این آزمون
 * جلویش را می‌گیرد از جنس منطق نبود، از جنس **ترتیب** بود.
 *
 * ناحیه‌ها در effect خودشان در رجیستری ثبت می‌شوند و effect بعد از رندر
 * اجرا می‌شود. پس در اولین رندر، وقتی `BuilderItem` منوی انتقال را می‌ساخت،
 * رجیستری هنوز خالی بود — و چون هیچ state ای عوض نشده بود، رندر دومی هم در
 * کار نبود. نتیجه: منو خالی می‌ماند تا کاربر تصادفاً کار دیگری بکند.
 *
 * `resolveDrop` این را نمی‌گرفت چون منطقش درست بود. فقط رندر واقعی می‌گیردش.
 *
 * بدون @testing-library نوشته شده — نصب نیست و برای این یک آزمون هم لازم
 * نیست؛ `react-dom/client` و `act` کافی‌اند.
 */

import { act } from 'react';
import { createRoot } from 'react-dom/client';

import BuilderItem from '../components/BuilderItem';
import BuilderRow from '../components/BuilderRow';
import DragDropProvider from '../components/DragDropProvider';
import SortableZone from '../components/SortableZone';

/*
 * دو نکتهٔ محیط آزمون، و هر دو به یک دلیل: `@wordpress/jest-console` هر
 * `console.error` غیرمنتظره را شکست حساب می‌کند، پس هشدار هم مثل خطا
 * آزمون را می‌اندازد.
 *
 * ۱) `act` از `react` برداشته می‌شود نه از `react-dom/test-utils`؛ دومی در
 *    ری‌اکت ۱۸٫۳ منسوخ شده و هشدار می‌دهد.
 * ۲) بدون این پرچم، هر `act()` هشدار «محیط آزمون پیکربندی نشده» می‌دهد.
 */
global.IS_REACT_ACT_ENVIRONMENT = true;

/**
 * بومی با دو سطر و ناحیه‌های هم‌نام — همان چیدمانی که ابهام می‌سازد.
 *
 * @param {Object}   props        پراپ‌ها.
 * @param {Function} props.onMove فراخوان جابه‌جایی.
 * @return {JSX.Element} بوم آزمون.
 */
function Canvas( { onMove } ) {
	const zone = ( rowId, key, items ) => (
		<SortableZone
			key={ key }
			id={ `${ rowId }.${ key }` }
			label={ 'start' === key ? 'راست' : 'وسط' }
			items={ items }
			renderItem={ ( item ) => (
				<BuilderItem icon={ item.icon } label={ item.label } />
			) }
		/>
	);

	return (
		<DragDropProvider onMove={ onMove }>
			<BuilderRow title="سطر اصلی">
				{ zone( 'main', 'start', [ { key: 'logo', label: 'لوگو' } ] ) }
				{ zone( 'main', 'center', [] ) }
			</BuilderRow>
			<BuilderRow title="سطر موبایل">
				{ zone( 'mobile', 'start', [] ) }
				{ zone( 'mobile', 'center', [] ) }
			</BuilderRow>
		</DragDropProvider>
	);
}

describe( 'منوی انتقال', () => {
	let container;
	let root;

	beforeEach( () => {
		container = document.createElement( 'div' );
		document.body.appendChild( container );
		root = createRoot( container );
	} );

	afterEach( () => {
		act( () => root.unmount() );
		container.remove();
	} );

	const render = ( onMove = () => {} ) => {
		act( () => {
			root.render( <Canvas onMove={ onMove } /> );
		} );
	};

	const menuToggle = () =>
		container.querySelector( '[aria-haspopup="menu"]' );

	it( 'در همان رندر اول ساخته می‌شود، نه بعد از یک تعامل تصادفی', () => {
		render();

		// این همان چیزی است که باگ داشت: دکمهٔ منو اصلاً رندر نمی‌شد، چون
		// فهرست گزینه‌ها خالی بود.
		expect( menuToggle() ).not.toBeNull();
	} );

	it( 'نام ناحیه‌های هم‌نام را با نام سطر یکتا می‌کند', () => {
		render();

		act( () => {
			menuToggle().dispatchEvent(
				new window.MouseEvent( 'click', { bubbles: true } )
			);
		} );

		const labels = [ ...document.querySelectorAll( '.rk-menu__item' ) ].map(
			( el ) => el.textContent.replace( /\s+/g, ' ' ).trim()
		);

		expect( labels.length ).toBeGreaterThan( 0 );

		// نکتهٔ اصلی: «وسط» در دو سطر هست. اگر برچسب‌ها یکتا نباشند، کاربر
		// صفحه‌خوان نمی‌فهمد کدام کدام است.
		expect( new Set( labels ).size ).toBe( labels.length );
		expect( labels ).toContain( 'سطر موبایل › وسط' );
	} );

	it( 'انتخاب یک مقصد، `onMove` را با مبدأ و مقصد درست صدا می‌زند', () => {
		const onMove = jest.fn();
		render( onMove );

		act( () => {
			menuToggle().dispatchEvent(
				new window.MouseEvent( 'click', { bubbles: true } )
			);
		} );

		const target = [
			...document.querySelectorAll( '.rk-menu__item' ),
		].find( ( el ) => el.textContent.includes( 'سطر موبایل › راست' ) );

		act( () => {
			target.dispatchEvent(
				new window.MouseEvent( 'click', { bubbles: true } )
			);
		} );

		expect( onMove ).toHaveBeenCalledWith( {
			item: expect.objectContaining( { key: 'logo' } ),
			from: { zone: 'main.start', index: 0 },
			to: { zone: 'mobile.start', index: 0 },
		} );
	} );
} );
