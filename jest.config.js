/**
 * پیکربندی جِست.
 *
 * یک دلیل دارد که این فایل وجود دارد: نگاشت `rahkar-ui` به `src/`.
 *
 * کد `src/builder/` عمداً از `'rahkar-ui'` import می‌کند نه از مسیر نسبی، تا
 * در بیلد پکیج external شود و کامپوننت‌های پایه در دو باندل کپی نشوند
 * (توضیح کامل در `webpack.config.js`). ولی جِست این را به `build/index.js`
 * resolve می‌کرد — یعنی به باندل ساخته‌شدهٔ UMD که انتظار دارد
 * `window.wp.components` موجود باشد — و هر آزمونی که ری‌اکت را واقعاً رندر
 * می‌کرد با خطای گنگِ «Cannot read properties of undefined» می‌افتاد.
 *
 * علتش `modulePaths: [ '<rootDir>' ]` در پریست وردپرس به‌علاوهٔ فیلد `main`
 * در `package.json` است. نگاشت زیر همان را به منبع برمی‌گرداند.
 *
 * `moduleNameMapper` کاملِ پریست را بازنویسی می‌کند نه ادغام، پس نگاشت
 * استایل هم باید دستی تکرار شود؛ بدون آن، `import './styles/index.css'` در
 * `src/index.js` آزمون‌ها را می‌شکند.
 */

const defaultConfig = require( '@wordpress/scripts/config/jest-unit.config' );

module.exports = {
	...defaultConfig,

	moduleNameMapper: {
		'\\.(scss|css)$': require.resolve(
			'@wordpress/jest-preset-default/scripts/style-mock.js'
		),
		'^rahkar-ui$': '<rootDir>/src/index.js',
	},
};
