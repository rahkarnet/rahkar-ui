/**
 * آزمون ابزارهای آرایه‌ای لایهٔ بیلدر.
 *
 * این سه تابع همان چند خطی‌اند که مصرف‌کننده بعد از `onMove` و `onAdd`
 * می‌نویسد. آزمودنشان مهم است چون معنای `to.index` بین «جابه‌جایی داخل یک
 * ناحیه» و «درج در ناحیهٔ دیگر» فرق دارد، و همین تفاوت جایی است که اشتباه
 * رخ می‌دهد.
 */

import { dndId, insertAt, isValidZoneId, moveWithin, removeAt } from '../utils';

describe( 'dndId', () => {
	it( 'ناحیه و کلید را با هم ترکیب می‌کند', () => {
		expect( dndId( 'main.start', 'logo' ) ).toBe( 'main.start::logo' );
	} );

	it( 'شناسهٔ ناحیهٔ حاوی جداکننده نامعتبر است', () => {
		expect( isValidZoneId( 'main.start' ) ).toBe( true );
		expect( isValidZoneId( 'main::start' ) ).toBe( false );
	} );
} );

describe( 'moveWithin', () => {
	it( '`toIndex` جایگاه نهایی است', () => {
		expect( moveWithin( [ 'a', 'b', 'c' ], 0, 2 ) ).toEqual( [
			'b',
			'c',
			'a',
		] );
		expect( moveWithin( [ 'a', 'b', 'c' ], 2, 0 ) ).toEqual( [
			'c',
			'a',
			'b',
		] );
	} );

	it( 'آرایهٔ اصلی را دست نمی‌زند', () => {
		const items = [ 'a', 'b', 'c' ];
		moveWithin( items, 0, 2 );
		expect( items ).toEqual( [ 'a', 'b', 'c' ] );
	} );
} );

describe( 'insertAt و removeAt', () => {
	it( '`toIndex` یعنی «پیش از آیتمی که اکنون اینجاست»', () => {
		expect( insertAt( [ 'a', 'c' ], 'b', 1 ) ).toEqual( [ 'a', 'b', 'c' ] );
		expect( insertAt( [ 'a', 'b' ], 'c', 2 ) ).toEqual( [ 'a', 'b', 'c' ] );
	} );

	it( 'برداشتن از مبدأ', () => {
		expect( removeAt( [ 'a', 'b', 'c' ], 1 ) ).toEqual( [ 'a', 'c' ] );
	} );

	it( 'جابه‌جایی بین دو ناحیه = برداشتن از مبدأ + درج در مقصد', () => {
		const from = [ 'logo', 'menu' ];
		const to = [ 'phone', 'cta' ];

		expect( removeAt( from, 0 ) ).toEqual( [ 'menu' ] );
		expect( insertAt( to, 'logo', 1 ) ).toEqual( [
			'phone',
			'logo',
			'cta',
		] );
	} );
} );
