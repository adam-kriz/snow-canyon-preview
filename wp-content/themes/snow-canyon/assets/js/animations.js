/*
 * Tiché animace při scrollování: obsah sekcí se při příchodu do obrazovky
 * jen plynule objeví (bez posouvání, bez postupného naskakování).
 * Přehrává se POKAŽDÉ, když se prvek vrátí na obrazovku (Adam to tak chce).
 * Vzhled je v site.css (sekce „Animace“). Lidé s vypnutými animacemi
 * v systému (prefers-reduced-motion) nic nevidí.
 */
( function () {
	window.sctrAnim = true;
	if ( ! document.documentElement.classList.contains( 'sctr-js' ) ) return;

	var items = Array.prototype.slice.call( document.querySelectorAll( '.sctr-section > *' ) );

	if ( ! ( 'IntersectionObserver' in window ) ) {
		items.forEach( function ( el ) { el.classList.add( 'is-in' ); } );
		return;
	}

	/* Ukázat: jakmile okraj prvku vjede na obrazovku (threshold 0). Dřív to
	   čekalo na 10 % prvku, a u vysokých bloků (celé Intro na mobilu) tak
	   zůstávala dlouho prázdná plocha. Schovat (pro další přehrání): až když
	   prvek úplně zmizí z obrazovky. */
	var showIO = new IntersectionObserver( function ( entries ) {
		entries.forEach( function ( e ) { if ( e.isIntersecting ) e.target.classList.add( 'is-in' ); } );
	}, { rootMargin: '0px 0px -40px 0px', threshold: 0 } );
	var hideIO = new IntersectionObserver( function ( entries ) {
		entries.forEach( function ( e ) { if ( ! e.isIntersecting ) e.target.classList.remove( 'is-in' ); } );
	}, { threshold: 0 } );
	items.forEach( function ( el ) {
		showIO.observe( el );
		hideIO.observe( el );
	} );
} )();
