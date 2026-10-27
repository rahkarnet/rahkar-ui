/**
 * افزونهٔ وبپک — نگهبان پاکیِ یک نقطهٔ ورود.
 *
 * مسئله‌ای که حل می‌کند واقعی است و یک‌بار همین‌جا اتفاق افتاد: کافی است یک
 * `export` تازه در `src/index.js` به‌اشتباه از `src/builder/` بردارد، تا کل
 * dnd-kit داخل باندل اصلی بیفتد. بیلد موفق می‌شود، هیچ هشداری نیست، و تنها
 * نشانه‌اش این است که باندلِ هر پلاگینی که فقط صفحهٔ تنظیمات دارد، حدود ۲۱
 * کیلوبایت بزرگ‌تر شده.
 *
 * نسخهٔ اول این نگهبان دنبال یک رشتهٔ متنی از dnd-kit در فایل ساخته‌شده
 * می‌گشت. کار نکرد: آن رشته در `screenReaderInstructions` است و وقتی نشت از
 * راه `useSortable` باشد (نه `DndContext`)، tree-shaking رشته را دور می‌اندازد
 * و نگهبان در سکوت رد می‌شود — دقیقاً همان سکوتی که قرار بود بشکند.
 *
 * پس به‌جای فایل خروجی، گراف ماژول‌ها بررسی می‌شود. آنجا نشتی نمی‌تواند
 * پنهان شود: یا ماژول در چانک این entry هست یا نیست.
 */

const PLUGIN = 'ForbidModulesInEntry';

/**
 * پیمایش یک ماژول و هرچه داخلش ادغام شده.
 *
 * در حالت production وبپک ماژول‌ها را scope-hoist می‌کند: ده‌ها فایل داخل یک
 * `ConcatenatedModule` می‌روند و آنچه از چانک بیرون می‌آید فقط همان یکی است،
 * با `resource` برابر ریشه‌اش (`./src/index.js`). یعنی بررسیِ سطح‌بالا در
 * production هیچ‌وقت چیزی نمی‌بیند — و دقیقاً همان‌جاست که باید ببیند.
 *
 * این تابع اولین نسخهٔ همین نگهبان را که فقط سطح اول را می‌دید، درست می‌کند.
 *
 * @param {Object} module ماژول وبپک.
 * @yield {Object} خود ماژول و همهٔ ماژول‌های ادغام‌شده در آن.
 */
function* flatten( module ) {
	yield module;

	// `ConcatenatedModule.modules` — در ماژول‌های معمولی وجود ندارد.
	const inner = module.modules;

	if ( inner && 'function' === typeof inner[ Symbol.iterator ] ) {
		for ( const child of inner ) {
			yield* flatten( child );
		}
	}
}

module.exports = class ForbidModulesInEntry {
	/**
	 * @param {Object} options         گزینه‌ها.
	 * @param {string} options.entry   نام نقطهٔ ورودی که باید پاک بماند.
	 * @param {RegExp} options.forbid  الگوی مسیر ماژول‌های ممنوع.
	 * @param {string} options.message توضیحی که کنار خطا چاپ می‌شود.
	 */
	constructor( { entry, forbid, message } ) {
		this.entry = entry;
		this.forbid = forbid;
		this.message = message;
	}

	apply( compiler ) {
		compiler.hooks.thisCompilation.tap( PLUGIN, ( compilation ) => {
			// `afterSeal`: چانک‌ها بسته شده‌اند و گراف نهایی است، ولی هنوز
			// چیزی روی دیسک ننشسته.
			compilation.hooks.afterSeal.tap( PLUGIN, () => {
				const entrypoint = compilation.entrypoints.get( this.entry );

				if ( ! entrypoint ) {
					return;
				}

				const offenders = new Set();

				for ( const chunk of entrypoint.chunks ) {
					const modules =
						compilation.chunkGraph.getChunkModulesIterable( chunk );

					for ( const module of modules ) {
						for ( const one of flatten( module ) ) {
							const resource =
								one.resource ||
								( one.identifier && one.identifier() ) ||
								'';

							if ( this.forbid.test( resource ) ) {
								offenders.add( resource );
							}
						}
					}
				}

				if ( 0 === offenders.size ) {
					return;
				}

				const list = [ ...offenders ]
					.slice( 0, 5 )
					.map( ( file ) => `  - ${ file }` )
					.join( '\n' );

				const more =
					offenders.size > 5
						? `\n  … و ${ offenders.size - 5 } ماژول دیگر`
						: '';

				compilation.errors.push(
					new Error(
						`${ PLUGIN }: ماژول ممنوع در نقطهٔ ورودی «${ this.entry }».\n` +
							`${ this.message }\n${ list }${ more }`
					)
				);
			} );
		} );
	}
};
