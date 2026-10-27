/**
 * Tooltip — راهنمای شناور
 *
 * روی `Tooltip` بستهٔ ‎@wordpress/components‎ سوار نشده، و این یکی از معدود
 * جاهایی است که سوار نشدن آگاهانه است نه از سر تنبلی:
 *
 * ۱) تولتیپ وردپرس فقط روی فرزندی کار می‌کند که پراپ‌های رویداد را بپذیرد؛
 *    روی یک `<span>` ساده یا فرزند تودرتو بی‌صدا هیچ نمی‌کند.
 * ۲) حباب را با emotion و در یک پرتال می‌سازد، پس نه با توکن‌ها قابل
 *    استایل‌دهی است و نه در مارک‌آپ سادهٔ صفحهٔ نمایشی و فرم‌های PHP دیده می‌شود.
 *
 * این نسخه فقط CSS است: نمایش با `:hover` و `:focus-within` والد. هیچ
 * جاوااسکریپتی برای موقعیت‌یابی اجرا نمی‌شود.
 *
 * چیزی که ندارد و عمداً ندارد: تشخیص برخورد با لبهٔ صفحه. تولتیپ بدون
 * جاوااسکریپت نمی‌تواند بفهمد از کادر بیرون زده. داخل بوم و نوار ابزار — که
 * تنها جای استفاده‌اش است — این اتفاق نمی‌افتد؛ اگر جایی افتاد، `placement`
 * را دستی عوض کنید.
 */

import { cloneElement, isValidElement } from '@wordpress/element';
import cx from '../../utils/cx';

let uid = 0;
const nextId = () => `rk-tooltip-${ ++uid }`;

export default function Tooltip( {
	/** متن راهنما. اگر خالی باشد، کامپوننت فقط فرزندش را برمی‌گرداند. */
	text,
	/** میان‌بر کیبورد — کنار متن و با فونت مونواسپیس نشان داده می‌شود. */
	shortcut,
	/** `top` | `bottom` | `start` | `end` — دو تای آخر از جهت متن پیروی می‌کنند. */
	placement = 'top',
	/** راهنما را موقتاً خاموش می‌کند بی‌آنکه لازم باشد کامپوننت حذف شود. */
	disabled = false,
	id,
	className,
	children,
	...props
} ) {
	if ( ! text || disabled ) {
		return children ?? null;
	}

	const bubbleId = id || nextId();

	/*
	 * فرزند اگر عنصر باشد، `aria-describedby` مستقیم روی خودش می‌نشیند تا
	 * صفحه‌خوان متن را به همان دکمه وصل کند. اگر رشته یا عدد باشد، یک
	 * `<span>` قابل فوکوس دورش می‌پیچیم؛ وگرنه کاربر کیبورد هیچ راهی برای
	 * دیدن راهنما ندارد.
	 */
	const trigger = isValidElement( children ) ? (
		cloneElement( children, { 'aria-describedby': bubbleId } )
	) : (
		<span
			className="rk-tooltip__trigger"
			tabIndex={ 0 }
			aria-describedby={ bubbleId }
		>
			{ children }
		</span>
	);

	return (
		<span
			{ ...props }
			className={ cx(
				'rk-tooltip',
				placement !== 'top' && `rk-tooltip--${ placement }`,
				className
			) }
		>
			{ trigger }

			<span className="rk-tooltip__bubble" role="tooltip" id={ bubbleId }>
				{ text }
				{ shortcut && (
					<span className="rk-tooltip__shortcut">{ shortcut }</span>
				) }
			</span>
		</span>
	);
}
