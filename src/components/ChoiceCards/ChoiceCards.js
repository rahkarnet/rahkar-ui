/**
 * ChoiceCards — انتخاب تک‌گزینه‌ای با کارت
 *
 * کِی به‌جای `SegmentedControl`: وقتی هر گزینه به یک جمله توضیح نیاز دارد تا
 * انتخابش آگاهانه باشد — «فرم خالی / تماس با ما / رضایت مشتری»، «با کد تأیید /
 * بدون کد». کِی به‌جای `Select`: وقتی گزینه‌ها کم‌اند و دیدن همه با هم مهم است.
 *
 * زیرش رادیوی بومی است، نه دکمه با `role="radio"`: پیمایش با کلید جهت، گروه‌بندی
 * با `name` و اعلام صفحه‌خوان همه کار مرورگر است و جای اشتباه ندارد. جهت
 * کلیدها در راست‌به‌چپ را هم خود مرورگر درست می‌کند.
 */

import { useRef } from '@wordpress/element';
import cx from '../../utils/cx';
import Icon from '../../icons/Icon';

let uid = 0;
const nextName = () => `rk-choice-${ ++uid }`;

export default function ChoiceCards( {
	/** نام دسترس‌پذیر گروه — برای صفحه‌خوان اجباری است. */
	label,
	/** `[ { value, label, description?, icon?, badge?, disabled? } ]` */
	options = [],
	value,
	onChange,
	/** حداقل عرض هر کارت؛ تعداد ستون از عرض ظرف درمی‌آید. */
	minWidth,
	disabled = false,
	name,
	className,
	style,
	...props
} ) {
	const groupName = useRef( name || nextName() ).current;

	return (
		<div
			{ ...props }
			role="radiogroup"
			aria-label={ label }
			className={ cx( 'rk-choices', className ) }
			style={
				minWidth
					? { ...style, '--rk-choice-min-width': minWidth }
					: style
			}
		>
			{ options.map( ( option ) => {
				const selected = option.value === value;
				const isDisabled = disabled || option.disabled;
				const inputId = `${ groupName }-${ option.value }`;

				return (
					<label
						key={ option.value }
						htmlFor={ inputId }
						className={ cx( 'rk-choice', {
							'is-selected': selected,
							'is-disabled': isDisabled,
						} ) }
					>
						<input
							id={ inputId }
							type="radio"
							className="rk-choice__input"
							name={ groupName }
							value={ option.value }
							checked={ selected }
							disabled={ isDisabled }
							onChange={ () => onChange?.( option.value ) }
						/>

						{ option.icon && (
							<span className="rk-choice__icon">
								<Icon name={ option.icon } size="md" />
							</span>
						) }

						<span className="rk-choice__body">
							<span className="rk-choice__label">
								{ option.label }
								{ option.badge && (
									<span className="rk-choice__badge">
										{ option.badge }
									</span>
								) }
							</span>
							{ option.description && (
								<span className="rk-choice__description">
									{ option.description }
								</span>
							) }
						</span>

						<span className="rk-choice__check" aria-hidden="true">
							<Icon name="check" size="sm" />
						</span>
					</label>
				);
			} ) }
		</div>
	);
}
