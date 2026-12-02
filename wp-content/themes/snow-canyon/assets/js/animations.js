/*
 * Jemné animace při scrollování: části sekcí se při příchodu do obrazovky
 * plynule objeví (zprůhlednění + malý posun nahoru). Karty a položky seznamů
 * naskakují kousek po sobě. Vzhled je v site.css (sekce „Animace“).
 * Lidé s vypnutými animacemi v systému (prefers-reduced-motion) nic nevidí.
 */
( function () {
	window.sctrAnim = true;
	var root = document.documentElement;

	/* Stín pod hlavičkou, jakmile stránka odjede z úplného vršku. */
	var header = document.querySelector( '.wp-site-blocks > header' );
	if ( header ) {
		var onScroll = function () { header.classList.toggle( 'is-scrolled', window.scrollY > 8 ); };
		window.addEventListener( 'scroll', onScroll, { passive: true } );
		onScroll();
	}

	if ( ! root.classList.contains( 'sctr-js' ) ) return;

	var groups = [
		'.sctr-section > :not(.sctr-cards):not(.sctr-know__list):not(.sctr-steps):not(.sctr-seasons__cols)',
		'.sctr-cards > .sctr-card',
		'.sctr-know__list > li',
		'.sctr-steps > li',
		'.sctr-seasons__cols > .sctr-season'
	];
	var items = [];
	groups.forEach( function ( sel, g ) {
		document.querySelectorAll( sel ).forEach( function ( el ) {
			/* Karty a položky seznamů se zpožďují podle pořadí (max. 0,4 s). */
			var d = 0;
			if ( g > 0 ) {
				var i = Array.prototype.indexOf.call( el.parentNode.children, el );
				d = Math.min( i * 0.09, 0.4 );
			}
			el.dataset.sctrDelay = d + 's';
			el.style.setProperty( '--sctr-d', el.dataset.sctrDelay );
			items.push( el );
		} );
	} );

	function show( el ) {
		if ( el.classList.contains( 'is-in' ) ) return;
		el.style.setProperty( '--sctr-d', el.dataset.sctrDelay );
		el.classList.add( 'is-in' );
		/* Po doběhnutí zrušit zpoždění, aby hover reagoval hned. */
		clearTimeout( el._sctrTimer );
		el._sctrTimer = setTimeout( function () { el.style.setProperty( '--sctr-d', '0s' ); }, 1300 );
	}

	function hide( el ) {
		if ( ! el.classList.contains( 'is-in' ) ) return;
		clearTimeout( el._sctrTimer );
		el.style.setProperty( '--sctr-d', '0s' );
		el.classList.remove( 'is-in' );
	}

	if ( ! ( 'IntersectionObserver' in window ) ) {
		items.forEach( show );
		return;
	}

	/*
	 * Animace se přehrávají POKAŽDÉ, když prvek přijde na obrazovku, ne jen
	 * poprvé. Ukázat: když je prvek aspoň trochu vidět nad spodním okrajem.
	 * Schovat (připravit na další přehrání): až když úplně zmizí z obrazovky,
	 * aby nic neproblikávalo na okraji.
	 */
	var showIO = new IntersectionObserver( function ( entries ) {
		entries.forEach( function ( e ) { if ( e.isIntersecting ) show( e.target ); } );
	}, { rootMargin: '0px 0px -8% 0px', threshold: 0.1 } );
	var hideIO = new IntersectionObserver( function ( entries ) {
		entries.forEach( function ( e ) { if ( ! e.isIntersecting ) hide( e.target ); } );
	}, { threshold: 0 } );
	items.forEach( function ( el ) {
		showIO.observe( el );
		hideIO.observe( el );
	} );

	/* Úvod: když úplně odjede z obrazovky, připravit jeho animaci znovu
	   (třída is-out ji vypne, po návratu se odebere a animace jede od začátku). */
	var hero = document.querySelector( '.sctr-hero' );
	if ( hero ) {
		new IntersectionObserver( function ( entries ) {
			hero.classList.toggle( 'is-out', ! entries[ 0 ].isIntersecting );
		}, { threshold: 0 } ).observe( hero );
	}
} )();
