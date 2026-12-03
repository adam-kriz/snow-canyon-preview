/*
 * Kliknutí na odkaz v menu (#rides, #seasons …) posune stránku tak, aby byla
 * sekce svisle vycentrovaná pod hlavičkou. Když je sekce vyšší než okno,
 * zarovná se nahoru těsně pod hlavičku, aby nebyl uříznutý její začátek.
 */
( function () {
	function headerHeight() {
		var h = document.querySelector( '.wp-site-blocks > header' );
		var admin = document.getElementById( 'wpadminbar' );
		return ( h ? h.offsetHeight : 0 ) + ( admin ? admin.offsetHeight : 0 );
	}

	/*
	 * Kam skočit:
	 *  1) sekce se vejde celá → vycentrovat ji,
	 *  2) vejde se aspoň její obsah (bez horního a dolního okraje) → vycentrovat obsah,
	 *  3) nevejde se ani obsah → začátek sekce přesně pod hlavičku.
	 * Sekce jsou v CSS aspoň tak vysoké jako obrazovka, takže 1) a 3) vypadají stejně:
	 * na obrazovce je vždy jen ta jedna sekce.
	 */
	/* Výška hlavičky pro CSS (sekce jsou aspoň na celou obrazovku pod hlavičkou) */
	function setHeadVar() {
		document.documentElement.style.setProperty( '--sctr-head', headerHeight() + 'px' );
	}
	setHeadVar();
	window.addEventListener( 'resize', setHeadVar );

	/* Roční kalendář u „Where we ride“: vyznačit aktuální měsíc (utažský čas),
	   ať je správně i ve statickém náhledu. */
	try {
		var month = parseInt( new Intl.DateTimeFormat( 'en-US', { timeZone: 'America/Denver', month: 'numeric' } ).format( new Date() ), 10 );
		document.querySelectorAll( '[data-sctr-month]' ).forEach( function ( el ) {
			el.classList.toggle( 'is-now', parseInt( el.getAttribute( 'data-sctr-month' ), 10 ) === month );
		} );
	} catch ( e ) {}
	window.addEventListener( 'load', setHeadVar );

	function scrollToSection( el, instant ) {
		var top = el.getBoundingClientRect().top + window.scrollY;
		var head = headerHeight();
		var free = window.innerHeight - head;
		var h = el.offsetHeight;
		var cs = getComputedStyle( el );
		var pt = parseFloat( cs.paddingTop ) || 0;
		var inner = h - pt - ( parseFloat( cs.paddingBottom ) || 0 );
		var target;
		if ( h <= free + 2 ) {
			target = top - head - ( free - h ) / 2;           // sekce = obrazovka → přesně pod hlavičku
		} else if ( inner <= free - 16 ) {
			target = top + pt - head - ( free - inner ) / 2;  // vysoká sekce, ale obsah se vejde
		} else {
			target = top - head;                               // nevejde se ani obsah → začátek sekce pod hlavičku
		}
		var reduce = window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches;
		window.scrollTo( { top: Math.max( 0, target ), behavior: ( reduce || instant ) ? 'instant' : 'smooth' } );
	}

	/* Po skoku přesunout i fokus klávesnice na cíl (důležité pro odkaz
	   „Skip to content“ a pro lidi, kteří web ovládají klávesou Tab). */
	function focusTarget( el ) {
		if ( ! el.hasAttribute( 'tabindex' ) ) el.setAttribute( 'tabindex', '-1' );
		el.focus( { preventScroll: true } );
	}

	document.addEventListener( 'click', function ( e ) {
		var a = e.target.closest( 'a[href*="#"]' );
		if ( ! a ) return;
		var url = new URL( a.href, location.href );
		if ( url.pathname !== location.pathname || ! url.hash ) return;
		var el = document.getElementById( decodeURIComponent( url.hash.slice( 1 ) ) );
		if ( ! el ) return;
		e.preventDefault();

		/* Klik v mobilním menu (pod 1000 px je menu překryv přes celou obrazovku).
		   WordPress ho někdy zavře sám ještě před tímhle skriptem. */
		var fromMenu = window.innerWidth < 1000 && !! a.closest( '.wp-block-navigation__responsive-container' );
		var close = document.querySelector( '.wp-block-navigation__responsive-container.is-menu-open .wp-block-navigation__responsive-container-close' );
		if ( close ) close.click();
		close = close || fromMenu;

		/* Adresu (#rides …) schválně neměníme, aby se stránka po obnovení
		   otevřela nahoře. */
		/* Po zavření mobilního menu WordPress vrátí fokus na tlačítko menu a tím
		   pohne stránkou. Počkat na to (nejdéle 600 ms) a až pak skočit na sekci. */
		if ( close ) {
			var done = false;
			var go = function () {
				if ( done ) return;
				done = true;
				document.removeEventListener( 'focusin', onFocus, true );
				setTimeout( function () { scrollToSection( el, true ); focusTarget( el ); }, 30 );
			};
			var onFocus = function ( ev ) {
				if ( ev.target.closest( '.wp-block-navigation__responsive-container-open' ) ) go();
			};
			document.addEventListener( 'focusin', onFocus, true );
			setTimeout( go, 600 );
		} else {
			scrollToSection( el );
			focusTarget( el );
		}
	} );

	/* Po otevření nebo obnovení stránky začínat vždycky nahoře (prohlížeč by
	   jinak vrátil poslední pozici). Výjimka: odkaz z jiné stránky s #kotvou
	   (např. z 404) – pak vycentrovat sekci a kotvu z adresy smazat. */
	if ( 'scrollRestoration' in history ) history.scrollRestoration = 'manual';
	window.addEventListener( 'load', function () {
		var el = location.hash && document.getElementById( decodeURIComponent( location.hash.slice( 1 ) ) );
		var fromOtherPage = el && document.referrer && new URL( document.referrer ).pathname !== location.pathname;
		if ( location.hash ) history.replaceState( null, '', location.pathname + location.search );
		if ( el && fromOtherPage ) {
			setTimeout( function () { scrollToSection( el, true ); }, 50 );
		} else {
			window.scrollTo( { top: 0, behavior: 'instant' } );
		}
	} );
} )();
