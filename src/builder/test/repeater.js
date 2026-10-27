/**
 * آزمون Repeater — افزودن، حذف، ویرایش و مرزهای min/max با رندر واقعی.
 *
 * درگ را اینجا نمی‌آزماییم؛ جابه‌جایی همان `onMove` بوم است که
 * `resolveDrop` و `moveMenu` پوشش می‌دهند. آنچه تازه است، شکل‌دادن به آرایه
 * است و همین باید درست باشد.
 */

import { act } from 'react';
import { createRoot } from 'react-dom/client';

import Repeater from '../components/Repeater';

global.IS_REACT_ACT_ENVIRONMENT = true;

let container;
let root;

beforeEach( () => {
	container = document.createElement( 'div' );
	document.body.appendChild( container );
	root = createRoot( container );
} );

afterEach( () => {
	act( () => root.unmount() );
	container.remove();
} );

const render = ( props ) =>
	act( () =>
		root.render(
			<Repeater
				label="گزینه‌ها"
				renderItem={ ( item, { update } ) => (
					<input
						value={ item.label }
						onChange={ ( e ) =>
							update( { label: e.target.value } )
						}
					/>
				) }
				{ ...props }
			/>
		)
	);

const items = [
	{ key: 'a', label: 'یک' },
	{ key: 'b', label: 'دو' },
];

test( 'افزودن ردیف تازه را ته فهرست می‌گذارد', () => {
	const onChange = jest.fn();
	render( {
		items,
		onChange,
		createItem: () => ( { key: 'c', label: '' } ),
	} );

	act( () => container.querySelector( '.rk-repeater__add' ).click() );

	expect( onChange ).toHaveBeenCalledWith( [
		...items,
		{ key: 'c', label: '' },
	] );
} );

test( 'حذف فقط همان ردیف را برمی‌دارد', () => {
	const onChange = jest.fn();
	render( { items, onChange } );

	act( () =>
		container.querySelectorAll( '.rk-repeater__remove' )[ 0 ].click()
	);

	expect( onChange ).toHaveBeenCalledWith( [ items[ 1 ] ] );
} );

test( 'در حداقل، دکمهٔ حذف و در حداکثر، دکمهٔ افزودن نیست', () => {
	render( {
		items,
		min: 2,
		max: 2,
		createItem: () => ( { key: 'c', label: '' } ),
	} );

	expect( container.querySelector( '.rk-repeater__remove' ) ).toBeNull();
	expect( container.querySelector( '.rk-repeater__add' ) ).toBeNull();
} );
