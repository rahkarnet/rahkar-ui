/**
 * پیکربندی وبپک — روی پیکربندی پیش‌فرض @wordpress/scripts سوار می‌شود.
 *
 * سه تفاوت با پیش‌فرض:
 *
 * ۱) چند نقطهٔ ورود به‌جای یکی.
 *
 *    `index` کل دیزاین سیستم است و ناگزیر به رانتایم وردپرس وابسته می‌شود:
 *    react-jsx-runtime، wp-components، wp-element، wp-i18n.
 *
 *    `form-guard` و `otp-input` هرکدام یک ماژول بدون import اند
 *    (`src/utils/formGuard.js` و `src/utils/otpInput.js`). جدا کردنشان یعنی
 *    صفحه‌ای که کامل سمت سرور رندر می‌شود — تنظیمات، یا صفحهٔ ورود پیامکی —
 *    مجبور نیست حدود ۱٫۱۵ مگابایت رانتایم وردپرس را فقط برای یک رفتار کوچک
 *    بیاورد. درستی این کار را `build/*.asset.php` نشان می‌دهد: آرایهٔ
 *    dependencies هرکدام باید خالی باشد. اگر نبود، این جداسازی هدفش را
 *    برنیاورده.
 *
 * ۲) خروجی به‌صورت library روی window منتشر می‌شود. پیش‌فرض wp-scripts برای
 *    پلاگین‌های بلوک است که فایلشان side-effect دارد (registerBlockType)، ولی
 *    این پکیج یک کتابخانه است: اگر library تعریف نشود، اکسپورت‌ها اصلاً بیرون
 *    نمی‌آیند و پلاگین دیگر نمی‌تواند از آن import کند.
 *
 *    نتیجه: `window.rahkarUI.ui`، `window.rahkarUI.formGuard` و
 *    `window.rahkarUI.otpInput` — همان الگویی که خود وردپرس با
 *    `window.wp.components` دارد. هر سه زیر `rahkarUI` می‌نشینند چون PHP پیش
 *    از این اسکریپت‌ها، `window.rahkarUI` را با version و spriteUrl ساخته است.
 *
 *    `library` اینجا روی هر entry جداگانه تعریف شده، نه روی `output`. اگر روی
 *    output بماند، همهٔ entry ها یک نام می‌گیرند و آخری بقیه را بازنویسی می‌کند.
 *
 * ۳) RtlCssPlugin حذف شده. این دیزاین سیستم از پایه راست‌به‌چپ نوشته شده؛ یک
 *    کپی «برگردانده‌شده» فقط تله است — اگر کسی اشتباهی enqueue کند، همه چیز
 *    چپ‌به‌راست می‌شود.
 */

const defaultConfig = require( '@wordpress/scripts/config/webpack.config' );
const DependencyExtractionWebpackPlugin = require( '@wordpress/dependency-extraction-webpack-plugin' );
const ForbidModulesInEntry = require( './scripts/forbid-modules-plugin' );

module.exports = {
	...defaultConfig,

	entry: {
		index: {
			import: './src/index.js',
			library: {
				name: [ 'rahkarUI', 'ui' ],
				type: 'window',
			},
		},
		builder: {
			import: './src/builder/index.js',
			library: {
				name: [ 'rahkarUI', 'builder' ],
				type: 'window',
			},
		},
		'form-guard': {
			import: './src/utils/formGuard.js',
			library: {
				name: [ 'rahkarUI', 'formGuard' ],
				type: 'window',
				// بدون این، فضای‌نام ماژول روی سراسری می‌نشیند نه خود تابع:
				// `window.rahkarUI.formGuard` می‌شود `{ default: fn }` و
				// صدا زدنش TypeError می‌دهد. عمداً فقط روی این‌جور entry های
				// تک‌اکسپورتی است — `index` چند اکسپورت نام‌دار دارد و
				// فضای‌نام‌بودنش درست است، ولی این یکی فقط یک default دارد.
				export: 'default',
			},
		},
		'otp-input': {
			import: './src/utils/otpInput.js',
			library: {
				name: [ 'rahkarUI', 'otpInput' ],
				type: 'window',
				export: 'default', // همان دلیل form-guard؛ این هم تک‌اکسپورتی است.
			},
		},
	},

	plugins: [
		...defaultConfig.plugins.filter(
			( plugin ) =>
				plugin.constructor.name !== 'RtlCssPlugin' &&
				plugin.constructor.name !== 'DependencyExtractionWebpackPlugin'
		),

		/*
		 * جایگزینِ پیکربندی‌شدهٔ همان افزونه‌ای که بالا حذف شد.
		 *
		 * `builder` به خود دیزاین سیستم نیاز دارد. اگر با import نسبی برداردش،
		 * `Button` و `Icon` و `cx` در هر دو باندل کپی می‌شوند. پس `rahkar-ui`
		 * برای این entry external است — دقیقاً همان کاری که پلاگین‌های
		 * مصرف‌کننده در webpack خودشان می‌کنند (نمونه در README).
		 *
		 * چرا از راه این افزونه و نه `externals` ساده: `externals` فقط به
		 * webpack می‌گوید ماژول را بیرون بگذار. آن‌وقت `builder.asset.php`
		 * خالی از `rahkar-ui` در می‌آید و وردپرس هیچ تضمینی برای ترتیب لود
		 * نمی‌دهد — یعنی اسکریپت بیلدر ممکن است پیش از دیزاین سیستم اجرا شود
		 * و روی `undefined` بیفتد. `requestToHandle` همان وابستگی را داخل
		 * فایل asset می‌نویسد.
		 *
		 * `useDefaults` روشن می‌ماند، پس نگاشت‌های @wordpress/* و react
		 * دست‌نخورده‌اند؛ اینجا فقط یک مورد به آن‌ها اضافه می‌شود.
		 */
		new DependencyExtractionWebpackPlugin( {
			requestToExternal( request ) {
				if ( 'rahkar-ui' === request ) {
					return [ 'rahkarUI', 'ui' ];
				}
			},
			requestToHandle( request ) {
				if ( 'rahkar-ui' === request ) {
					return 'rahkar-ui';
				}
			},
		} ),

		/*
		 * نگهبان جدا بودن باندل‌ها.
		 *
		 * جدا کردن `builder` فقط وقتی معنا دارد که واقعاً جدا بماند. یک
		 * `export` اشتباه در `src/index.js` کافی است تا کل dnd-kit به باندل
		 * اصلی بیاید — بی‌هیچ خطایی، و تنها با ۲۱ کیلوبایت حجم اضافه برای
		 * هر مصرف‌کننده‌ای که فقط صفحهٔ تنظیمات دارد.
		 */
		new ForbidModulesInEntry( {
			entry: 'index',
			forbid: /[\\/]node_modules[\\/]@dnd-kit[\\/]/,
			message:
				'باندل اصلی نباید dnd-kit داشته باشد. یعنی چیزی در src/index.js ' +
				'یا src/components/ از src/builder/ import می‌کند. وابستگی باید ' +
				'یک‌طرفه بماند: بیلدر از دیزاین سیستم برمی‌دارد، نه برعکس.',
		} ),
	],
};
