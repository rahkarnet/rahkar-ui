/**
 * آزمون هستهٔ تصمیم رهاکردن.
 *
 * این تنها بخشی از لایهٔ بیلدر است که واقعاً منطق دارد؛ بقیه پوسته‌اند. و چون
 * `resolveDrop` نه به ری‌اکت وابسته است نه به DOM، همه‌اش با فراخوانی ساده
 * آزموده می‌شود — بی‌نیاز از شبیه‌سازی درگ.
 *
 * مسیر واقعی درگ (موس، لمس، کیبورد) اینجا آزموده نمی‌شود و نباید هم بشود؛
 * آن رفتار مال dnd-kit است و آزمون خودش را دارد.
 */

import {
	DROP_ADD,
	DROP_MOVE,
	DROP_NONE,
	DROP_REMOVE,
	indexZones,
	resolveDrop,
} from '../resolveDrop';
import { dndId } from '../utils';

/**
 * یک ناحیهٔ نمونه.
 *
 * @param {string}   id      شناسهٔ ناحیه.
 * @param {string[]} keys    کلید آیتم‌ها، به ترتیب.
 * @param {Object}   [extra] بازنویسی پیش‌فرض‌ها — مثلاً `clone` یا `group`.
 * @return {Object} تعریف ناحیه.
 */
const zone = ( id, keys, extra = {} ) => ( {
	id,
	label: id,
	group: 'header',
	clone: false,
	items: keys.map( ( key ) => ( { key, label: key } ) ),
	...extra,
} );

/** چیدمان پایه: یک پالت و دو ناحیهٔ بوم. */
const layout = () => [
	zone( 'palette', [ 'logo', 'menu', 'phone' ], { clone: true } ),
	zone( 'main.start', [ 'logo' ] ),
	zone( 'main.end', [ 'phone', 'cta' ] ),
];

describe( 'indexZones', () => {
	it( 'هر آیتم را با شناسهٔ ترکیبی ناحیه و کلید نمایه می‌کند', () => {
		const index = indexZones( layout() );

		expect( index.get( 'main.end::cta' ) ).toMatchObject( {
			zoneId: 'main.end',
			index: 1,
			total: 2,
		} );
	} );

	it( 'یک کلید در دو ناحیهٔ مختلف تداخل ندارد', () => {
		const index = indexZones( layout() );

		// «logo» هم در پالت است هم در main.start
		expect( index.get( 'palette::logo' ).zoneId ).toBe( 'palette' );
		expect( index.get( 'main.start::logo' ).zoneId ).toBe( 'main.start' );
	} );

	it( 'کلید تکراری داخل یک ناحیه را گزارش می‌کند', () => {
		const warn = jest.fn();
		indexZones( [ zone( 'main.start', [ 'logo', 'logo' ] ) ], warn );

		expect( warn ).toHaveBeenCalledTimes( 1 );
		expect( warn.mock.calls[ 0 ][ 0 ] ).toContain( 'logo' );
	} );
} );

describe( 'resolveDrop — جابه‌جایی', () => {
	it( 'رها شدن روی آیتمی در ناحیهٔ دیگر، جابه‌جایی است', () => {
		const result = resolveDrop( {
			zones: layout(),
			activeId: dndId( 'main.start', 'logo' ),
			overId: dndId( 'main.end', 'cta' ),
		} );

		expect( result.type ).toBe( DROP_MOVE );
		expect( result.from ).toEqual( { zone: 'main.start', index: 0 } );
		expect( result.to ).toEqual( { zone: 'main.end', index: 1 } );
	} );

	it( 'رها شدن روی فضای خالی ناحیه یعنی ته همان ناحیه', () => {
		const result = resolveDrop( {
			zones: layout(),
			activeId: dndId( 'main.start', 'logo' ),
			overId: 'main.end',
		} );

		expect( result.type ).toBe( DROP_MOVE );
		expect( result.to ).toEqual( { zone: 'main.end', index: 2 } );
	} );

	it( 'ترتیب‌دهی داخل یک ناحیه هم جابه‌جایی است', () => {
		const result = resolveDrop( {
			zones: layout(),
			activeId: dndId( 'main.end', 'cta' ),
			overId: dndId( 'main.end', 'phone' ),
		} );

		expect( result.type ).toBe( DROP_MOVE );
		expect( result.from ).toEqual( { zone: 'main.end', index: 1 } );
		expect( result.to ).toEqual( { zone: 'main.end', index: 0 } );
	} );

	it( 'رها شدن سر جای خودش هیچ رویدادی نمی‌سازد', () => {
		const result = resolveDrop( {
			zones: layout(),
			activeId: dndId( 'main.end', 'phone' ),
			overId: dndId( 'main.end', 'phone' ),
		} );

		expect( result.type ).toBe( DROP_NONE );
		expect( result.reason ).toBe( 'unchanged' );
	} );
} );

describe( 'resolveDrop — پالت', () => {
	it( 'کشیدن از پالت افزودن است، نه جابه‌جایی', () => {
		const result = resolveDrop( {
			zones: layout(),
			activeId: dndId( 'palette', 'menu' ),
			overId: 'main.start',
		} );

		expect( result.type ).toBe( DROP_ADD );
		expect( result.item.key ).toBe( 'menu' );
		expect( result.to ).toEqual( { zone: 'main.start', index: 1 } );
	} );

	it( 'پالت مقصد نیست — رها کردن روی آن هیچ نمی‌کند', () => {
		const result = resolveDrop( {
			zones: layout(),
			activeId: dndId( 'main.end', 'cta' ),
			overId: 'palette',
		} );

		expect( result.type ).toBe( DROP_NONE );
		expect( result.reason ).toBe( 'target-is-palette' );
	} );
} );

describe( 'resolveDrop — مرزها', () => {
	it( 'رها شدن بیرون از هر ناحیه، حذف است', () => {
		const result = resolveDrop( {
			zones: layout(),
			activeId: dndId( 'main.end', 'cta' ),
			overId: null,
		} );

		expect( result.type ).toBe( DROP_REMOVE );
		expect( result.from ).toEqual( { zone: 'main.end', index: 1 } );
	} );

	it( 'ناحیه‌های ناهم‌گروه آیتم هم را نمی‌پذیرند', () => {
		const zones = [
			...layout(),
			zone( 'product.main', [], { group: 'product' } ),
		];

		const result = resolveDrop( {
			zones,
			activeId: dndId( 'main.end', 'cta' ),
			overId: 'product.main',
		} );

		expect( result.type ).toBe( DROP_NONE );
		expect( result.reason ).toBe( 'group-mismatch' );
	} );

	it( 'وتوی canDrop بر همه‌چیز مقدم است', () => {
		const result = resolveDrop( {
			zones: layout(),
			activeId: dndId( 'main.start', 'logo' ),
			overId: 'main.end',
			canDrop: () => false,
		} );

		expect( result.type ).toBe( DROP_NONE );
		expect( result.reason ).toBe( 'vetoed' );
	} );

	it( 'canDrop مبدأ و مقصد را می‌بیند', () => {
		const canDrop = jest.fn( () => true );

		resolveDrop( {
			zones: layout(),
			activeId: dndId( 'main.start', 'logo' ),
			overId: 'main.end',
			canDrop,
		} );

		expect( canDrop ).toHaveBeenCalledWith( {
			item: expect.objectContaining( { key: 'logo' } ),
			from: { zone: 'main.start', index: 0 },
			to: { zone: 'main.end', index: 2 },
		} );
	} );

	it( 'شناسهٔ ناشناخته بی‌سروصدا رد می‌شود', () => {
		const result = resolveDrop( {
			zones: layout(),
			activeId: 'main.start::ghost',
			overId: 'main.end',
		} );

		expect( result.type ).toBe( DROP_NONE );
		expect( result.reason ).toBe( 'unknown-source' );
	} );
} );
