/**
 * آزمون فوکوس منوی کشویی.
 *
 * این آزمون برای باگی نوشته شد که هیچ‌کدام از بررسی‌های دیگر ندیدندش و فقط
 * وقتی یک آدم روی صفحه کلیک کرد پیدا شد: منو باز می‌شد و **هیچ‌وقت بسته
 * نمی‌شد**. نه با کلیک بیرون، نه با Escape. کاربر ده منو را هم‌زمان باز کرده
 * بود.
 *
 * علت: `Dropdown` وردپرس بسته‌شدن را از روی خارج شدن فوکوس تشخیص می‌دهد، و
 * فوکوس هیچ‌وقت وارد منو نمی‌شد — چون همهٔ گزینه‌ها `tabindex="-1"` دارند و
 * `focusOnMount="firstElement"` چیزی برای فوکوس پیدا نمی‌کرد.
 *
 * پس آنچه اینجا آزموده می‌شود رفتار قابل‌دیدن نیست، **فوکوس** است. همان چیزی
 * که وقتی خراب باشد، شمردن گره‌های DOM هیچ ایرادی نشان نمی‌دهد.
 *
 * یک چیز اینجا آزموده **نمی‌شود**: بسته شدن با کلیک بیرون. آن رفتار مال
 * `Popover` وردپرس است و جِست نسخهٔ `@wordpress/components` را از
 * `node_modules` برمی‌دارد، نه همان نسخه‌ای که وردپرس روی سایت سرو می‌کند —
 * پس نتیجه‌اش اینجا چیزی دربارهٔ رفتار واقعی نمی‌گوید. آن مسیر با باندل
 * واقعی وردپرس در خود پیشخوان آزموده شد.
 */

import { act } from 'react';
import { createRoot } from 'react-dom/client';
import DropdownMenu from '..';

global.IS_REACT_ACT_ENVIRONMENT = true;

describe( 'فوکوس منوی کشویی', () => {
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

	const items = [
		{ key: 'a', label: 'گزینهٔ یک', onClick: () => {} },
		{ key: 'b', label: 'گزینهٔ دو', onClick: () => {} },
	];

	const render = () =>
		act( () => {
			root.render( <DropdownMenu label="عملیات" items={ items } /> );
		} );

	const toggle = () => container.querySelector( '[aria-haspopup="menu"]' );
	const menu = () => document.querySelector( '.rk-menu' );

	const open = () => {
		act( () => {
			toggle().focus();
			toggle().dispatchEvent(
				new window.MouseEvent( 'click', { bubbles: true } )
			);
		} );
	};

	it( 'با باز شدن، فوکوس وارد منو می‌شود', () => {
		render();
		open();

		expect( menu() ).not.toBeNull();

		// نکتهٔ اصلی. اگر فوکوس بیرون بماند، وردپرس هیچ‌وقت نمی‌فهمد که باید
		// ببندد و منو تا ابد باز می‌ماند.
		expect( document.activeElement ).toBe( menu() );
	} );

	it( 'با بسته شدن، فوکوس گم نمی‌شود', () => {
		render();
		open();

		const opener = toggle();

		// بستن با همان دکمه — مسیری که به نسخهٔ @wordpress/components
		// وابسته نیست.
		act( () => {
			opener.dispatchEvent(
				new window.MouseEvent( 'click', { bubbles: true } )
			);
		} );

		expect( menu() ).toBeNull();

		// بدون این، کاربر کیبورد بعد از بستن منو باید از اول کل صفحه را
		// Tab بزند.
		expect( document.activeElement ).toBe( opener );
	} );

	it( 'کلید جهت از داخل منو گزینه‌ها را می‌گیرد', () => {
		render();
		open();

		act( () => {
			menu().dispatchEvent(
				new window.KeyboardEvent( 'keydown', {
					key: 'ArrowDown',
					bubbles: true,
				} )
			);
		} );

		expect( document.activeElement.textContent ).toContain( 'گزینهٔ یک' );
	} );
} );
