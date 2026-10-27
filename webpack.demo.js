/**
 * پیکربندی وبپک برای صفحهٔ نمایشیِ بوم — جدا از بیلد پکیج.
 *
 * چرا اصلاً یک پیکربندی دوم لازم شد: `demo/index.html` مارک‌آپ ساده است و
 * مستقیم از `src/` می‌خواند، پس فقط CSS را نشان می‌دهد. بوم درگ‌ودراپ ری‌اکت
 * است و بدون بیلد اصلاً اجرا نمی‌شود.
 *
 * سه تفاوت با پیکربندی پکیج، و هر سه از یک ریشه می‌آیند — اینجا هیچ‌چیز
 * external نیست:
 *
 * ۱) `DependencyExtractionWebpackPlugin` حذف شده. در بیلد پکیج، ری‌اکت و
 *    `@wordpress/*` را بیرون می‌گذارد چون وردپرس خودش آن‌ها را دارد. صفحهٔ
 *    نمایشی وردپرسی ندارد، پس همه‌چیز باید داخل باندل بیاید.
 *
 * ۲) به همین دلیل `rahkar-ui` هم باید به خودِ `src/` نگاشت شود. کد
 *    `src/builder/` عمداً از `'rahkar-ui'` import می‌کند نه از مسیر نسبی
 *    (توضیحش در `webpack.config.js`)، و بدون این alias اینجا اصلاً resolve
 *    نمی‌شود.
 *
 * ۳) `ForbidModulesInEntry` هم نیست: آن نگهبان مواظب است dnd-kit به باندل
 *    اصلیِ پکیج نشت نکند. اینجا فقط یک باندل داریم و dnd-kit عضو درستِ آن
 *    است.
 *
 * خروجی در `demo/build/` می‌نشیند و در `.gitignore` است — محصول نیست، ابزار
 * دیدن است.
 */

const path = require( 'path' );
const defaultConfig = require( '@wordpress/scripts/config/webpack.config' );

const DROPPED_PLUGINS = [
	'RtlCssPlugin',
	'DependencyExtractionWebpackPlugin',
	'ForbidModulesInEntry',
];

module.exports = {
	...defaultConfig,

	entry: {
		app: path.resolve( __dirname, 'demo/app/index.js' ),
	},

	output: {
		...defaultConfig.output,
		path: path.resolve( __dirname, 'demo/build' ),
		filename: '[name].js',
	},

	resolve: {
		...defaultConfig.resolve,
		alias: {
			...defaultConfig.resolve?.alias,
			'rahkar-ui': path.resolve( __dirname, 'src/index.js' ),
		},
	},

	plugins: defaultConfig.plugins.filter(
		( plugin ) => ! DROPPED_PLUGINS.includes( plugin.constructor.name )
	),
};
