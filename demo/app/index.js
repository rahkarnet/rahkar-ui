/**
 * نقطهٔ ورود صفحهٔ نمایشیِ بوم.
 *
 * برخلاف `demo/index.html` که مارک‌آپ ساده است، این یکی واقعاً اجرا می‌شود:
 * بوم درگ‌ودراپ ری‌اکت است و جز با بیلد دیده نمی‌شود.
 *
 * `style.css` بستهٔ `@wordpress/components` هم اینجا import می‌شود. در
 * پیشخوان وردپرس خودش لود است، ولی اینجا وردپرسی در کار نیست و بدون آن
 * پاپ‌اورِ `DropdownMenu` جای درستی نمی‌نشیند.
 */

import '@wordpress/components/build-style/style.css';
import { createRoot } from 'react-dom/client';
import { setSpriteUrl } from 'rahkar-ui';
import HeaderBuilder from './HeaderBuilder';
import './demo-app.css';

// اسپرایت را PHP معمولاً روی `window.rahkarUI.spriteUrl` می‌گذارد؛ اینجا دستی.
setSpriteUrl( '../src/icons/sprite.svg' );

const container = document.getElementById( 'rk-demo-root' );

if ( container ) {
	createRoot( container ).render( <HeaderBuilder /> );
}
