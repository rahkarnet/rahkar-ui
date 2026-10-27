/**
 * دادهٔ ساختگی سربرگ‌ساز.
 *
 * شکل پیکربندی عمداً همان چیزی است که تم `rahkar-corporate` امروز در
 * `rahkar_header_config` ذخیره می‌کند — سطر، ناحیه، و فهرست شناسهٔ ویجت‌ها.
 * اگر شکل دیگری می‌ساختیم، دمو چیزی را نشان می‌داد که به درد فاز ۳ نمی‌خورد.
 *
 * رجیستری ویجت‌ها اینجاست و نه در `rahkar-ui` — همان مرزی که در `BUILDER.md`
 * نوشته شده: دیزاین سیستم نباید بداند «لوگو» چیست.
 */

/** ویجت‌های در دسترس — در تم واقعی از `rahkar_header_components()` می‌آید. */
export const WIDGETS = [
	{ key: 'logo', label: 'لوگو', icon: 'image' },
	{ key: 'menu', label: 'منو / مگامنو', icon: 'menu' },
	{ key: 'search_form', label: 'فرم جستجو', icon: 'search' },
	{ key: 'search_icon', label: 'آیکون جستجو', icon: 'search' },
	{ key: 'menu_toggle', label: 'دکمه منوی موبایل', icon: 'menu' },
	{ key: 'phone', label: 'شماره تماس', icon: 'phone' },
	{ key: 'account', label: 'حساب کاربری', icon: 'user' },
	{ key: 'cart', label: 'سبد خرید', icon: 'cart' },
	{ key: 'consult_cta', label: 'دکمه مشاوره', icon: 'type' },
];

/** سطرهای بوم و ناحیه‌هایشان. */
export const ROWS = [
	{
		id: 'main',
		title: 'سطر اصلی — دسکتاپ',
		description: 'در عرض‌های بزرگ‌تر از ۷۸۲ پیکسل رندر می‌شود.',
		zones: [
			{ id: 'start', label: 'راست' },
			{ id: 'center', label: 'وسط' },
			{ id: 'end', label: 'چپ' },
		],
	},
	{
		id: 'mobile',
		title: 'سطر موبایل',
		description: 'فقط در عرض‌های کوچک.',
		zones: [
			{ id: 'start', label: 'راست' },
			{ id: 'center', label: 'وسط' },
			{ id: 'end', label: 'چپ' },
		],
	},
];

/**
 * شناسهٔ ناحیه در رجیستری بیلدر — نباید «::» داشته باشد.
 * @param rowId
 * @param zone
 */
export const zoneId = ( rowId, zone ) => `${ rowId }.${ zone }`;

/** چیدمان آغازین. */
export const INITIAL = {
	main: {
		enabled: true,
		zones: {
			start: [ { key: 'logo', label: 'لوگو', icon: 'image' } ],
			center: [ { key: 'menu', label: 'منو / مگامنو', icon: 'menu' } ],
			end: [
				{ key: 'phone', label: 'شماره تماس', icon: 'phone' },
				{ key: 'cart', label: 'سبد خرید', icon: 'cart' },
			],
		},
	},
	mobile: {
		enabled: true,
		zones: {
			start: [
				{ key: 'menu_toggle', label: 'دکمه منوی موبایل', icon: 'menu' },
			],
			center: [ { key: 'logo', label: 'لوگو', icon: 'image' } ],
			end: [],
		},
	},
};

/**
 * کلید یکتا داخل یک ناحیه.
 *
 * قاعده‌ای که `dndId` می‌گذارد این است: کلید باید داخل ناحیهٔ خودش یکتا
 * باشد. همان ویجت در دو ناحیهٔ مختلف مشکلی ندارد — و سربرگ‌ساز واقعی هم
 * همین را لازم دارد. ولی دو «شماره تماس» در یک ناحیه باید از هم جدا شوند.
 *
 * @param {Array}  items آیتم‌های ناحیهٔ مقصد.
 * @param {string} key   کلید پیشنهادی.
 * @return {string} کلیدی که در این ناحیه آزاد است.
 */
export function freeKey( items, key ) {
	if ( ! items.some( ( item ) => item.key === key ) ) {
		return key;
	}

	let n = 2;
	while ( items.some( ( item ) => item.key === `${ key }-${ n }` ) ) {
		n++;
	}
	return `${ key }-${ n }`;
}
