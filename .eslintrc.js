/**
 * پیکربندی ESLint.
 *
 * تا پیش از لایهٔ بیلدر، این فایل اصلاً لازم نبود و پیش‌فرض
 * `@wordpress/scripts` کار را می‌کرد. یک دلیل دارد که اضافه شد:
 *
 * کدِ `src/builder/` از `rahkar-ui` — یعنی خودِ همین پکیج — import می‌کند، نه
 * از مسیر نسبی. این عمدی است: `rahkar-ui` برای entry بیلدر در webpack
 * external است تا `Button` و `Icon` در هر دو باندل کپی نشوند (توضیح کامل در
 * `webpack.config.js` و `BUILDER.md`).
 *
 * ولی `import/no-unresolved` این را نمی‌داند و دنبال پوشه‌ای به نام
 * `node_modules/rahkar-ui` می‌گردد که وجود ندارد. `import/core-modules`
 * دقیقاً برای همین است: فهرست ماژول‌هایی که همیشه در زمان اجرا موجودند و
 * نباید روی دیسک دنبالشان گشت.
 *
 * راه دیگر، تعریف `exports` در `package.json` بود تا self-reference نودی کار
 * کند. عمداً انتخاب نشد: `exports` مسیرهای قابل import را قفل می‌کند و
 * پلاگین‌هایی که امروز مستقیم از `rahkar-ui/src/...` یا `rahkar-ui/php/...`
 * برمی‌دارند، بی‌هیچ خطای روشنی می‌شکنند.
 */

module.exports = {
	extends: [ require.resolve( '@wordpress/scripts/config/.eslintrc.js' ) ],

	settings: {
		'import/core-modules': [ 'rahkar-ui' ],
	},
};
