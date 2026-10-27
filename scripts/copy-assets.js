/**
 * مرحلهٔ پس از ساخت.
 *
 * سه کار می‌کند:
 *
 *   ۱) بررسی هم‌خوانی نسخه بین `package.json` و `VERSION` در `src/index.js`.
 *      این دو اگر از هم جدا بیفتند، بارگذارندهٔ PHP نسخه‌ای را گزارش می‌کند که
 *      با چیزی که واقعاً در باندل است فرق دارد — و هیچ‌جا خطایی نمی‌دهد.
 *
 *   ۲) کپی اسپرایت آیکون. webpack آن را نمی‌بیند چون از JS بازگردانی نمی‌شود
 *      و کامپوننت Icon با <use> از راه URL می‌خواندش.
 *
 *   ۳) نوشتن `build/manifest.json`، به‌همراه بررسی سلامت entry های مستقل
 *      (form-guard، otp-input): وابستگی خالی + شکل سراسریِ درست.
 *
 * دربارهٔ مانیفست: اسکریپت‌های سینکِ پلاگین‌ها معمولاً نسخهٔ semver را مقایسه
 * می‌کنند، ولی semver فقط وقتی عوض می‌شود که کسی یادش بماند بالایش ببرد. اگر
 * کامپوننت تازه‌ای اضافه شود و نسخه دست‌نخورده بماند، سینک هیچ دلیلی برای
 * آوردن بیلد تازه نمی‌بیند و پلاگین در سکوت CSS قدیمی را اجرا می‌کند.
 *
 * `assetHash` هش محتوایی است که خود webpack تولید می‌کند و با هر تغییر واقعی
 * عوض می‌شود — چه نسخه بالا رفته باشد چه نه. سینک باید همین را مقایسه کند.
 */

const fs = require( 'fs' );
const path = require( 'path' );
const crypto = require( 'crypto' );
const vm = require( 'vm' );

const root = path.resolve( __dirname, '..' );
const buildDir = path.join( root, 'build' );

const fail = ( message ) => {
	// eslint-disable-next-line no-console
	console.error( `rahkar-ui: ${ message }` );
	process.exit( 1 );
};

// ---------- ۱. هم‌خوانی نسخه ----------

const pkg = JSON.parse(
	fs.readFileSync( path.join( root, 'package.json' ), 'utf8' )
);

const entrySource = fs.readFileSync(
	path.join( root, 'src/index.js' ),
	'utf8'
);
const declared = entrySource.match( /export const VERSION = '([^']+)'/ );

if ( ! declared ) {
	fail( 'ثابت VERSION در src/index.js پیدا نشد.' );
}

if ( declared[ 1 ] !== pkg.version ) {
	fail(
		`نسخه‌ها هم‌خوان نیستند — package.json روی ${ pkg.version } است و ` +
			`src/index.js روی ${ declared[ 1 ] }. هر دو باید یکی باشند. ` +
			'(`npm version patch/minor` هر دو را با هم بالا می‌برد.)'
	);
}

if ( ! fs.existsSync( buildDir ) ) {
	fail( 'پوشهٔ build وجود ندارد. اول `npm run build`.' );
}

// ---------- ۲. کپی اسپرایت ----------

const sprite = path.join( root, 'src/icons/sprite.svg' );

if ( ! fs.existsSync( sprite ) ) {
	fail( 'src/icons/sprite.svg پیدا نشد.' );
}

fs.copyFileSync( sprite, path.join( buildDir, 'sprite.svg' ) );

// ---------- ۳. مانیفست + سلامت entry های مستقل ----------

const sha = ( file ) =>
	crypto
		.createHash( 'sha256' )
		.update( fs.readFileSync( file ) )
		.digest( 'hex' )
		.slice( 0, 16 );

const readAsset = ( name ) => {
	const file = path.join( buildDir, `${ name }.asset.php` );
	if ( ! fs.existsSync( file ) ) {
		return null;
	}
	const body = fs.readFileSync( file, 'utf8' );
	const version =
		( body.match( /'version' => '([^']+)'/ ) || [] )[ 1 ] || null;
	const deps = ( body.match( /'dependencies' => array\(([^)]*)\)/ ) ||
		[] )[ 1 ];
	return {
		version,
		dependencies: deps
			? deps
					.split( ',' )
					.map( ( d ) => d.trim().replace( /^'|'$/g, '' ) )
					.filter( Boolean )
			: [],
	};
};

const indexAsset = readAsset( 'index' );
const assetVersion = indexAsset ? indexAsset.version : null;

/*
 * entry هایی که عمداً بدون هیچ وابستگی‌اند و باید همان‌طور بمانند — نگاشتِ
 * نام entry به نام کلیدشان زیر window.rahkarUI (همان‌طور که در
 * webpack.config.js با `library.name` تعریف شده‌اند).
 *
 * وقتی entry مستقل تازه‌ای اضافه شد (مثل otp-input امروز)، فقط همین‌جا یک
 * سطر اضافه می‌شود؛ بررسی وابستگی و شکل سراسری برای هرکدام خودکار اجرا
 * می‌شود — لازم نیست منطق بررسی دوباره کپی-پیست شود.
 */
const STANDALONE_ENTRIES = {
	'form-guard': 'formGuard',
	'otp-input': 'otpInput',
};

/*
 * entry بیلدر — برعکس آن دو، عمداً وابسته است.
 *
 * `rahkar-ui` باید در وابستگی‌هایش باشد. اگر نباشد، وردپرس هیچ ترتیبی برای
 * لود تضمین نمی‌کند و اسکریپت بیلدر ممکن است پیش از دیزاین سیستم اجرا شود و
 * روی `undefined` بیفتد — بیلد موفق، فایل سر جایش، و خطا فقط در مرورگرِ
 * کاربر.
 */
const BUILDER_ENTRY = 'builder';
const BUILDER_REQUIRED_DEP = 'rahkar-ui';

/*
 * نشت‌نکردن dnd-kit به باندل اصلی اینجا بررسی نمی‌شود.
 *
 * نسخهٔ اول همین‌جا بود و دنبال یک رشتهٔ متنی از dnd-kit در `build/index.js`
 * می‌گشت. با یک نشت واقعی آزموده شد و نگرفت: آن رشته در
 * `screenReaderInstructions` است و وقتی نشت از راه `useSortable` باشد،
 * tree-shaking رشته را دور می‌اندازد در حالی که ۲۱ کیلوبایت کد سر جایش است.
 *
 * بررسیِ درست روی گراف ماژول‌های وبپک است، نه روی فایل خروجی — و آنجا هم
 * انجام می‌شود: `ForbidModulesInEntry` در `webpack.config.js`.
 */

const standaloneAssets = {};

for ( const [ entryName, globalKey ] of Object.entries( STANDALONE_ENTRIES ) ) {
	const asset = readAsset( entryName );
	standaloneAssets[ entryName ] = asset;

	if ( ! asset ) {
		continue; // این entry هنوز ساخته نشده (مثلاً بیلد جزئی)؛ جای دیگری بررسی می‌شود.
	}

	// نقطهٔ کل ماجرای جدا کردن این entry ها همین است. اگر روزی وابستگی پیدا
	// کنند، مصرف‌کننده‌ای که فقط همین رفتار کوچک را می‌خواهد دوباره رانتایم
	// وردپرس را می‌بلعد — و چون هیچ‌جا خطایی نمی‌دهد، فقط اینجا می‌شود گرفتش.
	if ( asset.dependencies.length > 0 ) {
		fail(
			`خروجی ${ entryName } باید بدون وابستگی باشد، ولی این‌ها را ` +
				`اعلام کرده: ${ asset.dependencies.join( '، ' ) }`
		);
	}

	/*
	 * شکل سراسری.
	 *
	 * این همان چیزی است که بی‌صدا خراب می‌شود. اگر `library.export` از
	 * entry در webpack.config.js جا بیفتد، webpack فضای‌نام ماژول را روی
	 * سراسری می‌گذارد و `window.rahkarUI.X` می‌شود `{ default: fn }` —
	 * بیلد موفق، فایل سر جایش، وابستگی‌ها خالی، و صدا زدنش TypeError. یک بار
	 * دقیقاً همین برای form-guard افتاد و نگهبان در پیشخوان واقعی وصل نشد.
	 *
	 * پس به‌جای اعتماد به پیکربندی، باندل ساخته‌شده اجرا و شکلش سنجیده می‌شود.
	 */
	const bundlePath = path.join( buildDir, `${ entryName }.js` );
	const sandbox = { window: {} };

	try {
		vm.runInNewContext( fs.readFileSync( bundlePath, 'utf8' ), sandbox );
	} catch ( error ) {
		fail( `اجرای ${ entryName }.js شکست خورد: ${ error.message }` );
	}

	const exposed = ( sandbox.window.rahkarUI || {} )[ globalKey ];

	if ( typeof exposed !== 'function' ) {
		fail(
			`window.rahkarUI.${ globalKey } باید تابع باشد ولی ${ typeof exposed } ` +
				"است. احتمالاً `library.export: 'default'` از entry افتاده."
		);
	}
}

// ---------- ۴. سلامت entry بیلدر ----------

const builderAsset = readAsset( BUILDER_ENTRY );

if ( builderAsset ) {
	if ( ! builderAsset.dependencies.includes( BUILDER_REQUIRED_DEP ) ) {
		fail(
			`خروجی ${ BUILDER_ENTRY } باید «${ BUILDER_REQUIRED_DEP }» را در ` +
				'وابستگی‌هایش اعلام کند تا ترتیب لود تضمین شود، ولی این‌ها را ' +
				`اعلام کرده: ${
					builderAsset.dependencies.join( '، ' ) || '(هیچ)'
				}. احتمالاً requestToHandle از webpack.config.js افتاده.`
		);
	}
}

// ---------- ۵. مانیفست ----------

const listComponents = ( dir ) =>
	fs
		.readdirSync( path.join( root, dir ), { withFileTypes: true } )
		.filter( ( e ) => e.isDirectory() )
		.map( ( e ) => e.name )
		.sort();

const components = listComponents( 'src/components' );
const builderComponents = fs.existsSync(
	path.join( root, 'src/builder/components' )
)
	? listComponents( 'src/builder/components' )
	: [];

const manifestFiles = {
	'index.js': sha( path.join( buildDir, 'index.js' ) ),
	'index.css': sha( path.join( buildDir, 'index.css' ) ),
	'sprite.svg': sha( path.join( buildDir, 'sprite.svg' ) ),
};

const manifestScripts = {
	index: {
		handle: 'rahkar-ui',
		dependencies: indexAsset ? indexAsset.dependencies : [],
	},
};

for ( const [ entryName, globalKey ] of Object.entries( STANDALONE_ENTRIES ) ) {
	const bundlePath = path.join( buildDir, `${ entryName }.js` );
	if ( fs.existsSync( bundlePath ) ) {
		manifestFiles[ `${ entryName }.js` ] = sha( bundlePath );
	}
	manifestScripts[ entryName ] = {
		handle: `rahkar-ui-${ entryName }`,
		global: globalKey,
		dependencies: standaloneAssets[ entryName ]
			? standaloneAssets[ entryName ].dependencies
			: [],
	};
}

if ( builderAsset ) {
	manifestFiles[ 'builder.js' ] = sha(
		path.join( buildDir, `${ BUILDER_ENTRY }.js` )
	);

	const builderStyle = path.join( buildDir, `${ BUILDER_ENTRY }.css` );
	if ( fs.existsSync( builderStyle ) ) {
		manifestFiles[ 'builder.css' ] = sha( builderStyle );
	}

	manifestScripts[ BUILDER_ENTRY ] = {
		handle: `rahkar-ui-${ BUILDER_ENTRY }`,
		global: 'builder',
		dependencies: builderAsset.dependencies,
	};
}

const manifest = {
	name: pkg.name,
	version: pkg.version,
	// هش محتوای webpack — با هر تغییر واقعی عوض می‌شود، مستقل از semver.
	assetHash: assetVersion,
	files: manifestFiles,

	// اسکریپت‌های قابل enqueue و وابستگی‌های واقعی هرکدام. مصرف‌کننده از روی
	// همین تصمیم می‌گیرد کدام را بردارد.
	scripts: manifestScripts,
	components,

	// کامپوننت‌های لایهٔ بیلدر جدا فهرست می‌شوند چون در باندل جدا هستند:
	// مصرف‌کننده‌ای که فقط `index` را enqueue کرده، به این‌ها دسترسی ندارد.
	builderComponents,
	builtAt: new Date().toISOString(),
};

fs.writeFileSync(
	path.join( buildDir, 'manifest.json' ),
	JSON.stringify( manifest, null, 2 ) + '\n'
);

// eslint-disable-next-line no-console
console.log(
	`rahkar-ui: نسخهٔ ${ pkg.version } ساخته شد — ` +
		`${ components.length } کامپوننت + ${ builderComponents.length } کامپوننت بیلدر، ` +
		`هش ${ assetVersion }. ` +
		`entry های مستقل (${ Object.keys( STANDALONE_ENTRIES ).join(
			'، '
		) }) بدون وابستگی و تابع‌اند` +
		( builderAsset
			? '، و باندل بیلدر جدا و وابسته به rahkar-ui است.'
			: '.' )
);
