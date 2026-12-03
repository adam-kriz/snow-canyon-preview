/*
 * Žádost o rezervaci: hlídá Pattyina pravidla už při vyplňování.
 *  - podle data pozná místo (léto Red Mountain / zima Cottonwood) a ukáže jeho časy
 *  - v zimě o svátcích povolí jen 2h jízdu
 *  - ukáže jen tolik řádků jezdců, kolik jich je, a kontroluje věk/výšku/váhu
 *  - spočítá orientační cenu
 * Server (inc/booking.php) totéž kontroluje znovu.
 * Ve statickém náhledu (html[data-sctr-preview]) se nic neodesílá.
 */
( function () {
	var form = document.querySelector( '[data-sctr-booking]' );
	var C = window.SCTR;
	if ( ! form || ! C ) return;

	var $ = function ( sel, root ) { return ( root || form ).querySelector( sel ); };
	var $$ = function ( sel, root ) { return Array.prototype.slice.call( ( root || form ).querySelectorAll( sel ) ); };

	var dateInput = $( '#sctr-date' );
	var ridersSel = $( '#sctr-riders' );
	var whereEl = $( '[data-sctr-where]' );
	var summaryEl = $( '[data-sctr-summary]' );
	var errorsEl = $( '[data-sctr-errors]' );
	var touched = false;

	/* --- Datum, sezóna, svátky (stejně jako inc/seasons.php) ------------- */
	function pad( n ) { return ( n < 10 ? '0' : '' ) + n; }
	function seasonFor( ymd ) {
		var md = ymd.slice( 5 ), s = C.summerStart, w = C.winterStart;
		var summer = s < w ? ( md >= s && md < w ) : ! ( md >= w && md < s );
		return summer ? 'summer' : 'winter';
	}
	function nthWeekday( y, m, weekday, n ) {
		var first = new Date( Date.UTC( y, m - 1, 1 ) ).getUTCDay();
		return y + '-' + pad( m ) + '-' + pad( 1 + ( ( weekday - first + 7 ) % 7 ) + 7 * ( n - 1 ) );
	}
	function holidays( y ) {
		var a = y % 19, b = Math.floor( y / 100 ), c = y % 100, d = Math.floor( b / 4 ), e = b % 4;
		var f = Math.floor( ( b + 8 ) / 25 ), g = Math.floor( ( b - f + 1 ) / 3 ), h = ( 19 * a + b - d - g + 15 ) % 30;
		var i = Math.floor( c / 4 ), k = c % 4, l = ( 32 + 2 * e + 2 * i - h - k ) % 7, m = Math.floor( ( a + 11 * h + 22 * l ) / 451 );
		var em = Math.floor( ( h + l - 7 * m + 114 ) / 31 ), ed = ( ( h + l - 7 * m + 114 ) % 31 ) + 1;
		return [ y + '-01-01', nthWeekday( y, 1, 1, 3 ), nthWeekday( y, 2, 1, 3 ), y + '-' + pad( em ) + '-' + pad( ed ),
			nthWeekday( y, 11, 4, 4 ), y + '-12-24', y + '-12-25', y + '-12-31' ];
	}
	function isHoliday( ymd ) { return holidays( parseInt( ymd.slice( 0, 4 ), 10 ) ).indexOf( ymd ) !== -1; }
	function todayUtah() {
		return new Intl.DateTimeFormat( 'en-CA', { timeZone: 'America/Denver', year: 'numeric', month: '2-digit', day: '2-digit' } ).format( new Date() );
	}
	function niceDate( ymd ) {
		var p = ymd.split( '-' );
		return new Date( Date.UTC( +p[ 0 ], +p[ 1 ] - 1, +p[ 2 ] ) ).toLocaleDateString( 'en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' } );
	}

	/* Bez vybraného data ukázat časy podle dnešní sezóny. */
	function currentSeason() {
		return dateInput.value ? seasonFor( dateInput.value ) : document.documentElement.getAttribute( 'data-sctr-season' ) || 'summer';
	}

	if ( dateInput ) dateInput.min = todayUtah();

	/* Jízda vybraná odkazem „Request this ride“ (?ride=3h). Na webu to udělá
	   i server, ve statickém náhledu jen tenhle skript. */
	var wanted = new URLSearchParams( location.search ).get( 'ride' );
	if ( wanted && /^[a-z0-9-]+$/.test( wanted ) ) {
		var pick = $( 'input[name="ride"][value="' + wanted + '"]' );
		if ( pick ) pick.checked = true;
	}

	/* --- Časy podle místa -------------------------------------------------- */
	function updateTimes() {
		var season = currentSeason();
		$$( '[data-sctr-times]' ).forEach( function ( box ) {
			var on = box.getAttribute( 'data-sctr-times' ) === season;
			box.hidden = ! on;
			$$( 'input', box ).forEach( function ( inp ) {
				inp.disabled = ! on;
				if ( ! on ) inp.checked = false;
			} );
			var label = $( '.sctr-times__season', box );
			if ( label ) label.hidden = true; // u viditelné skupiny je místo napsané výš
		} );
	}

	/* --- Kde se pojede + svátky ------------------------------------------ */
	function updateWhere() {
		var ride = ( $( 'input[name="ride"]:checked' ) || {} ).value;
		var notes = [];
		$$( 'input[name="ride"]' ).forEach( function ( r ) { r.disabled = false; } );
		if ( ! dateInput.value ) {
			whereEl.textContent = '';
			return;
		}
		var season = seasonFor( dateInput.value );
		var p = C.places[ season ];
		notes.push( niceDate( dateInput.value ) + ': you will ride in the ' + p.name + ' with ' + p.brand + '.' );
		if ( season === 'winter' && isHoliday( dateInput.value ) ) {
			notes.push( 'It is a holiday, so only the 2 hour ride is available that day.' );
			$$( 'input[name="ride"]' ).forEach( function ( r ) {
				if ( r.value !== '2h' ) {
					r.disabled = true;
					if ( r.checked ) {
						r.checked = false;
						var two = $( 'input[name="ride"][value="2h"]' );
						if ( two ) two.checked = true;
					}
				}
			} );
		}
		whereEl.textContent = notes.join( ' ' );
	}

	/* --- Jezdci ------------------------------------------------------------ */
	function riderCount() { return parseInt( ridersSel.value, 10 ) || 1; }

	function updateRiders() {
		var n = riderCount();
		$$( '[data-sctr-rider]' ).forEach( function ( row ) {
			var on = parseInt( row.getAttribute( 'data-sctr-rider' ), 10 ) <= n;
			row.hidden = ! on;
			$$( 'input, select', row ).forEach( function ( el ) { el.disabled = ! on; } );
		} );
	}

	/* Problémy jednoho jezdce (stejná pravidla jako na serveru). */
	function riderIssues( row ) {
		var age = parseInt( $( 'input[name$="[age]"]', row ).value, 10 );
		var ft = parseInt( $( 'select[name$="[ft]"]', row ).value, 10 );
		var inch = parseInt( $( 'select[name$="[in]"]', row ).value, 10 );
		var lbs = parseInt( $( 'input[name$="[lbs]"]', row ).value, 10 );
		var out = { missing: false, problems: [], young: false };
		if ( ! age || isNaN( ft ) || isNaN( inch ) || ! lbs ) out.missing = true;
		if ( age && age < 6 ) out.problems.push( 'Riders must be at least 6 years old.' );
		if ( age >= 6 && age <= 7 ) out.young = true;
		if ( lbs > 240 ) out.problems.push( 'The weight limit is 240 lbs.' );
		else if ( lbs > 200 && ! isNaN( ft ) && ! isNaN( inch ) && ft * 12 + inch < 68 ) out.problems.push( 'Riders over 200 lbs must be over 5\'8".' );
		return out;
	}

	/* --- Kontrola celého formuláře --------------------------------------- */
	function check( showAll ) {
		var errors = [];
		var ride = $( 'input[name="ride"]:checked' );
		if ( ! ride ) errors.push( 'Choose a ride.' );
		if ( ! dateInput.value ) errors.push( 'Choose a date.' );
		else if ( dateInput.value < todayUtah() ) errors.push( 'Choose a date that is not in the past.' );
		if ( dateInput.value && ! $( 'input[name="time"]:checked:not(:disabled)' ) ) errors.push( 'Choose a start time.' );

		var young = 0, missing = 0;
		$$( '[data-sctr-rider]' ).forEach( function ( row ) {
			var msg = $( '.sctr-rider__msg', row );
			if ( row.hidden ) { msg.textContent = ''; row.classList.remove( 'is-bad' ); return; }
			var r = riderIssues( row );
			if ( r.young ) young++;
			if ( r.missing ) missing++;
			msg.textContent = r.problems.join( ' ' );
			row.classList.toggle( 'is-bad', r.problems.length > 0 );
			r.problems.forEach( function ( p ) {
				errors.push( 'Rider ' + row.getAttribute( 'data-sctr-rider' ) + ': ' + p );
			} );
		} );
		if ( young > 1 ) errors.push( 'Riders aged 6 and 7 are led by a guide, so only 1 rider of that age per ride.' );
		if ( missing ) errors.push( 'Fill in age, height and weight for every rider.' );

		if ( ! $( '#sctr-name' ).value.trim() ) errors.push( 'Tell us your name.' );
		if ( ( $( '#sctr-phone' ).value.replace( /\D/g, '' ) ).length < 7 ) errors.push( 'Give us a phone number so Patty can call you back.' );
		var email = $( '#sctr-email' ).value.trim();
		if ( email && ! /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test( email ) ) errors.push( 'Check your email address.' );
		if ( ! $( 'input[name="agree"]' ).checked ) errors.push( 'Confirm the cancellation policy.' );

		if ( showAll ) {
			errorsEl.innerHTML = errors.length
				? '<p><strong>Almost there. Please check:</strong></p><ul>' + errors.map( function ( e ) { return '<li>' + e + '</li>'; } ).join( '' ) + '</ul>'
				: '';
		}
		return errors;
	}

	/* --- Shrnutí a orientační cena ---------------------------------------- */
	function updateSummary() {
		var ride = $( 'input[name="ride"]:checked' );
		if ( ! ride ) { summaryEl.hidden = true; return; }
		var r = C.rides[ ride.value ];
		var n = riderCount();
		var total = n === 1 ? r.price * 2 : r.price * n;
		var parts = [ '<strong>' + r.title + '</strong> (' + r.trail + ')' ];
		if ( dateInput.value ) {
			var p = C.places[ seasonFor( dateInput.value ) ];
			parts.push( niceDate( dateInput.value ) + ', ' + p.name );
		}
		var time = $( 'input[name="time"]:checked:not(:disabled)' );
		if ( time ) parts.push( time.value );
		parts.push( n + ( n === 1 ? ' rider (private ride)' : ' riders' ) );
		summaryEl.innerHTML = '<p class="sctr-summary__what">' + parts.join( '<br>' ) + '</p>'
			+ '<p class="sctr-summary__price"><span>About</span> <strong>$' + Math.round( total ) + '</strong></p>'
			+ '<p class="sctr-summary__note">' + ( n === 1 ? 'A private ride is double the rate. ' : '' )
			+ 'Prices can change seasonally and on holidays. Patty confirms the final price when she calls.</p>';
		summaryEl.hidden = false;
	}

	function refresh() {
		updateTimes();
		updateWhere();
		updateRiders();
		updateSummary();
		check( touched );
	}

	form.addEventListener( 'input', refresh );
	form.addEventListener( 'change', refresh );

	form.addEventListener( 'submit', function ( e ) {
		touched = true;
		var errors = check( true );
		if ( errors.length ) {
			e.preventDefault();
			errorsEl.focus && errorsEl.setAttribute( 'tabindex', '-1' );
			errorsEl.scrollIntoView( { behavior: 'smooth', block: 'center' } );
			return;
		}
		if ( document.documentElement.hasAttribute( 'data-sctr-preview' ) ) {
			e.preventDefault();
			errorsEl.innerHTML = '<p><strong>This is a preview.</strong> On the finished website this request goes straight to Patty by email, and she calls back to confirm the ride. Nothing was sent.</p>';
			errorsEl.classList.add( 'is-info' );
			errorsEl.scrollIntoView( { behavior: 'smooth', block: 'center' } );
		}
	} );

	refresh();
} )();
