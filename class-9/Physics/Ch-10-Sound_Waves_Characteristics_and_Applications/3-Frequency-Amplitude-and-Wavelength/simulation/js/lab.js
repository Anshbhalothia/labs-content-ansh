/* Frequency, Amplitude and Wavelength. Needs three.js r128 (three.min.js). Includes the three.js r128 OrbitControls add-on (MIT). */
/* ===== lib/OrbitControls ===== */
( function () {

	// Unlike TrackballControls, it maintains the "up" direction object.up (+Y by default).
	//
	//    Orbit - left mouse / touch: one-finger move
	//    Zoom - middle mouse, or mousewheel / touch: two-finger spread or squish
	//    Pan - right mouse, or left mouse + ctrl/meta/shiftKey, or arrow keys / touch: two-finger move

	const _changeEvent = {
		type: 'change'
	};
	const _startEvent = {
		type: 'start'
	};
	const _endEvent = {
		type: 'end'
	};

	class OrbitControls extends THREE.EventDispatcher {

		constructor( object, domElement ) {

			super();
			if ( domElement === undefined ) console.warn( 'THREE.OrbitControls: The second parameter "domElement" is now mandatory.' );
			if ( domElement === document ) console.error( 'THREE.OrbitControls: "document" should not be used as the target "domElement". Please use "renderer.domElement" instead.' );
			this.object = object;
			this.domElement = domElement; // Set to false to disable this control

			this.enabled = true; // "target" sets the location of focus, where the object orbits around

			this.target = new THREE.Vector3(); // How far you can dolly in and out ( PerspectiveCamera only )

			this.minDistance = 0;
			this.maxDistance = Infinity; // How far you can zoom in and out ( OrthographicCamera only )

			this.minZoom = 0;
			this.maxZoom = Infinity; // How far you can orbit vertically, upper and lower limits.
			// Range is 0 to Math.PI radians.

			this.minPolarAngle = 0; // radians

			this.maxPolarAngle = Math.PI; // radians
			// How far you can orbit horizontally, upper and lower limits.
			// If set, the interval [ min, max ] must be a sub-interval of [ - 2 PI, 2 PI ], with ( max - min < 2 PI )

			this.minAzimuthAngle = - Infinity; // radians

			this.maxAzimuthAngle = Infinity; // radians
			// Set to true to enable damping (inertia)
			// If damping is enabled, you must call controls.update() in your animation loop

			this.enableDamping = false;
			this.dampingFactor = 0.05; // This option actually enables dollying in and out; left as "zoom" for backwards compatibility.
			// Set to false to disable zooming

			this.enableZoom = true;
			this.zoomSpeed = 1.0; // Set to false to disable rotating

			this.enableRotate = true;
			this.rotateSpeed = 1.0; // Set to false to disable panning

			this.enablePan = true;
			this.panSpeed = 1.0;
			this.screenSpacePanning = true; // if false, pan orthogonal to world-space direction camera.up

			this.keyPanSpeed = 7.0; // pixels moved per arrow key push
			// Set to true to automatically rotate around the target
			// If auto-rotate is enabled, you must call controls.update() in your animation loop

			this.autoRotate = false;
			this.autoRotateSpeed = 2.0; // 30 seconds per orbit when fps is 60
			// The four arrow keys

			this.keys = {
				LEFT: 'ArrowLeft',
				UP: 'ArrowUp',
				RIGHT: 'ArrowRight',
				BOTTOM: 'ArrowDown'
			}; // Mouse buttons

			this.mouseButtons = {
				LEFT: THREE.MOUSE.ROTATE,
				MIDDLE: THREE.MOUSE.DOLLY,
				RIGHT: THREE.MOUSE.PAN
			}; // Touch fingers

			this.touches = {
				ONE: THREE.TOUCH.ROTATE,
				TWO: THREE.TOUCH.DOLLY_PAN
			}; // for reset

			this.target0 = this.target.clone();
			this.position0 = this.object.position.clone();
			this.zoom0 = this.object.zoom; // the target DOM element for key events

			this._domElementKeyEvents = null; //
			// public methods
			//

			this.getPolarAngle = function () {

				return spherical.phi;

			};

			this.getAzimuthalAngle = function () {

				return spherical.theta;

			};

			this.listenToKeyEvents = function ( domElement ) {

				domElement.addEventListener( 'keydown', onKeyDown );
				this._domElementKeyEvents = domElement;

			};

			this.saveState = function () {

				scope.target0.copy( scope.target );
				scope.position0.copy( scope.object.position );
				scope.zoom0 = scope.object.zoom;

			};

			this.reset = function () {

				scope.target.copy( scope.target0 );
				scope.object.position.copy( scope.position0 );
				scope.object.zoom = scope.zoom0;
				scope.object.updateProjectionMatrix();
				scope.dispatchEvent( _changeEvent );
				scope.update();
				state = STATE.NONE;

			}; // this method is exposed, but perhaps it would be better if we can make it private...


			this.update = function () {

				const offset = new THREE.Vector3(); // so camera.up is the orbit axis

				const quat = new THREE.Quaternion().setFromUnitVectors( object.up, new THREE.Vector3( 0, 1, 0 ) );
				const quatInverse = quat.clone().invert();
				const lastPosition = new THREE.Vector3();
				const lastQuaternion = new THREE.Quaternion();
				const twoPI = 2 * Math.PI;
				return function update() {

					const position = scope.object.position;
					offset.copy( position ).sub( scope.target ); // rotate offset to "y-axis-is-up" space

					offset.applyQuaternion( quat ); // angle from z-axis around y-axis

					spherical.setFromVector3( offset );

					if ( scope.autoRotate && state === STATE.NONE ) {

						rotateLeft( getAutoRotationAngle() );

					}

					if ( scope.enableDamping ) {

						spherical.theta += sphericalDelta.theta * scope.dampingFactor;
						spherical.phi += sphericalDelta.phi * scope.dampingFactor;

					} else {

						spherical.theta += sphericalDelta.theta;
						spherical.phi += sphericalDelta.phi;

					} // restrict theta to be between desired limits


					let min = scope.minAzimuthAngle;
					let max = scope.maxAzimuthAngle;

					if ( isFinite( min ) && isFinite( max ) ) {

						if ( min < - Math.PI ) min += twoPI; else if ( min > Math.PI ) min -= twoPI;
						if ( max < - Math.PI ) max += twoPI; else if ( max > Math.PI ) max -= twoPI;

						if ( min <= max ) {

							spherical.theta = Math.max( min, Math.min( max, spherical.theta ) );

						} else {

							spherical.theta = spherical.theta > ( min + max ) / 2 ? Math.max( min, spherical.theta ) : Math.min( max, spherical.theta );

						}

					} // restrict phi to be between desired limits


					spherical.phi = Math.max( scope.minPolarAngle, Math.min( scope.maxPolarAngle, spherical.phi ) );
					spherical.makeSafe();
					spherical.radius *= scale; // restrict radius to be between desired limits

					spherical.radius = Math.max( scope.minDistance, Math.min( scope.maxDistance, spherical.radius ) ); // move target to panned location

					if ( scope.enableDamping === true ) {

						scope.target.addScaledVector( panOffset, scope.dampingFactor );

					} else {

						scope.target.add( panOffset );

					}

					offset.setFromSpherical( spherical ); // rotate offset back to "camera-up-vector-is-up" space

					offset.applyQuaternion( quatInverse );
					position.copy( scope.target ).add( offset );
					scope.object.lookAt( scope.target );

					if ( scope.enableDamping === true ) {

						sphericalDelta.theta *= 1 - scope.dampingFactor;
						sphericalDelta.phi *= 1 - scope.dampingFactor;
						panOffset.multiplyScalar( 1 - scope.dampingFactor );

					} else {

						sphericalDelta.set( 0, 0, 0 );
						panOffset.set( 0, 0, 0 );

					}

					scale = 1; // update condition is:
					// min(camera displacement, camera rotation in radians)^2 > EPS
					// using small-angle approximation cos(x/2) = 1 - x^2 / 8

					if ( zoomChanged || lastPosition.distanceToSquared( scope.object.position ) > EPS || 8 * ( 1 - lastQuaternion.dot( scope.object.quaternion ) ) > EPS ) {

						scope.dispatchEvent( _changeEvent );
						lastPosition.copy( scope.object.position );
						lastQuaternion.copy( scope.object.quaternion );
						zoomChanged = false;
						return true;

					}

					return false;

				};

			}();

			this.dispose = function () {

				scope.domElement.removeEventListener( 'contextmenu', onContextMenu );
				scope.domElement.removeEventListener( 'pointerdown', onPointerDown );
				scope.domElement.removeEventListener( 'wheel', onMouseWheel );
				scope.domElement.removeEventListener( 'touchstart', onTouchStart );
				scope.domElement.removeEventListener( 'touchend', onTouchEnd );
				scope.domElement.removeEventListener( 'touchmove', onTouchMove );
				scope.domElement.ownerDocument.removeEventListener( 'pointermove', onPointerMove );
				scope.domElement.ownerDocument.removeEventListener( 'pointerup', onPointerUp );

				if ( scope._domElementKeyEvents !== null ) {

					scope._domElementKeyEvents.removeEventListener( 'keydown', onKeyDown );

				} //scope.dispatchEvent( { type: 'dispose' } ); // should this be added here?

			}; //
			// internals
			//


			const scope = this;
			const STATE = {
				NONE: - 1,
				ROTATE: 0,
				DOLLY: 1,
				PAN: 2,
				TOUCH_ROTATE: 3,
				TOUCH_PAN: 4,
				TOUCH_DOLLY_PAN: 5,
				TOUCH_DOLLY_ROTATE: 6
			};
			let state = STATE.NONE;
			const EPS = 0.000001; // current position in spherical coordinates

			const spherical = new THREE.Spherical();
			const sphericalDelta = new THREE.Spherical();
			let scale = 1;
			const panOffset = new THREE.Vector3();
			let zoomChanged = false;
			const rotateStart = new THREE.Vector2();
			const rotateEnd = new THREE.Vector2();
			const rotateDelta = new THREE.Vector2();
			const panStart = new THREE.Vector2();
			const panEnd = new THREE.Vector2();
			const panDelta = new THREE.Vector2();
			const dollyStart = new THREE.Vector2();
			const dollyEnd = new THREE.Vector2();
			const dollyDelta = new THREE.Vector2();

			function getAutoRotationAngle() {

				return 2 * Math.PI / 60 / 60 * scope.autoRotateSpeed;

			}

			function getZoomScale() {

				return Math.pow( 0.95, scope.zoomSpeed );

			}

			function rotateLeft( angle ) {

				sphericalDelta.theta -= angle;

			}

			function rotateUp( angle ) {

				sphericalDelta.phi -= angle;

			}

			const panLeft = function () {

				const v = new THREE.Vector3();
				return function panLeft( distance, objectMatrix ) {

					v.setFromMatrixColumn( objectMatrix, 0 ); // get X column of objectMatrix

					v.multiplyScalar( - distance );
					panOffset.add( v );

				};

			}();

			const panUp = function () {

				const v = new THREE.Vector3();
				return function panUp( distance, objectMatrix ) {

					if ( scope.screenSpacePanning === true ) {

						v.setFromMatrixColumn( objectMatrix, 1 );

					} else {

						v.setFromMatrixColumn( objectMatrix, 0 );
						v.crossVectors( scope.object.up, v );

					}

					v.multiplyScalar( distance );
					panOffset.add( v );

				};

			}(); // deltaX and deltaY are in pixels; right and down are positive


			const pan = function () {

				const offset = new THREE.Vector3();
				return function pan( deltaX, deltaY ) {

					const element = scope.domElement;

					if ( scope.object.isPerspectiveCamera ) {

						// perspective
						const position = scope.object.position;
						offset.copy( position ).sub( scope.target );
						let targetDistance = offset.length(); // half of the fov is center to top of screen

						targetDistance *= Math.tan( scope.object.fov / 2 * Math.PI / 180.0 ); // we use only clientHeight here so aspect ratio does not distort speed

						panLeft( 2 * deltaX * targetDistance / element.clientHeight, scope.object.matrix );
						panUp( 2 * deltaY * targetDistance / element.clientHeight, scope.object.matrix );

					} else if ( scope.object.isOrthographicCamera ) {

						// orthographic
						panLeft( deltaX * ( scope.object.right - scope.object.left ) / scope.object.zoom / element.clientWidth, scope.object.matrix );
						panUp( deltaY * ( scope.object.top - scope.object.bottom ) / scope.object.zoom / element.clientHeight, scope.object.matrix );

					} else {

						// camera neither orthographic nor perspective
						console.warn( 'WARNING: OrbitControls.js encountered an unknown camera type - pan disabled.' );
						scope.enablePan = false;

					}

				};

			}();

			function dollyOut( dollyScale ) {

				if ( scope.object.isPerspectiveCamera ) {

					scale /= dollyScale;

				} else if ( scope.object.isOrthographicCamera ) {

					scope.object.zoom = Math.max( scope.minZoom, Math.min( scope.maxZoom, scope.object.zoom * dollyScale ) );
					scope.object.updateProjectionMatrix();
					zoomChanged = true;

				} else {

					console.warn( 'WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled.' );
					scope.enableZoom = false;

				}

			}

			function dollyIn( dollyScale ) {

				if ( scope.object.isPerspectiveCamera ) {

					scale *= dollyScale;

				} else if ( scope.object.isOrthographicCamera ) {

					scope.object.zoom = Math.max( scope.minZoom, Math.min( scope.maxZoom, scope.object.zoom / dollyScale ) );
					scope.object.updateProjectionMatrix();
					zoomChanged = true;

				} else {

					console.warn( 'WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled.' );
					scope.enableZoom = false;

				}

			} //
			// event callbacks - update the object state
			//


			function handleMouseDownRotate( event ) {

				rotateStart.set( event.clientX, event.clientY );

			}

			function handleMouseDownDolly( event ) {

				dollyStart.set( event.clientX, event.clientY );

			}

			function handleMouseDownPan( event ) {

				panStart.set( event.clientX, event.clientY );

			}

			function handleMouseMoveRotate( event ) {

				rotateEnd.set( event.clientX, event.clientY );
				rotateDelta.subVectors( rotateEnd, rotateStart ).multiplyScalar( scope.rotateSpeed );
				const element = scope.domElement;
				rotateLeft( 2 * Math.PI * rotateDelta.x / element.clientHeight ); // yes, height

				rotateUp( 2 * Math.PI * rotateDelta.y / element.clientHeight );
				rotateStart.copy( rotateEnd );
				scope.update();

			}

			function handleMouseMoveDolly( event ) {

				dollyEnd.set( event.clientX, event.clientY );
				dollyDelta.subVectors( dollyEnd, dollyStart );

				if ( dollyDelta.y > 0 ) {

					dollyOut( getZoomScale() );

				} else if ( dollyDelta.y < 0 ) {

					dollyIn( getZoomScale() );

				}

				dollyStart.copy( dollyEnd );
				scope.update();

			}

			function handleMouseMovePan( event ) {

				panEnd.set( event.clientX, event.clientY );
				panDelta.subVectors( panEnd, panStart ).multiplyScalar( scope.panSpeed );
				pan( panDelta.x, panDelta.y );
				panStart.copy( panEnd );
				scope.update();

			}

			function handleMouseUp( ) { // no-op
			}

			function handleMouseWheel( event ) {

				if ( event.deltaY < 0 ) {

					dollyIn( getZoomScale() );

				} else if ( event.deltaY > 0 ) {

					dollyOut( getZoomScale() );

				}

				scope.update();

			}

			function handleKeyDown( event ) {

				let needsUpdate = false;

				switch ( event.code ) {

					case scope.keys.UP:
						pan( 0, scope.keyPanSpeed );
						needsUpdate = true;
						break;

					case scope.keys.BOTTOM:
						pan( 0, - scope.keyPanSpeed );
						needsUpdate = true;
						break;

					case scope.keys.LEFT:
						pan( scope.keyPanSpeed, 0 );
						needsUpdate = true;
						break;

					case scope.keys.RIGHT:
						pan( - scope.keyPanSpeed, 0 );
						needsUpdate = true;
						break;

				}

				if ( needsUpdate ) {

					// prevent the browser from scrolling on cursor keys
					event.preventDefault();
					scope.update();

				}

			}

			function handleTouchStartRotate( event ) {

				if ( event.touches.length == 1 ) {

					rotateStart.set( event.touches[ 0 ].pageX, event.touches[ 0 ].pageY );

				} else {

					const x = 0.5 * ( event.touches[ 0 ].pageX + event.touches[ 1 ].pageX );
					const y = 0.5 * ( event.touches[ 0 ].pageY + event.touches[ 1 ].pageY );
					rotateStart.set( x, y );

				}

			}

			function handleTouchStartPan( event ) {

				if ( event.touches.length == 1 ) {

					panStart.set( event.touches[ 0 ].pageX, event.touches[ 0 ].pageY );

				} else {

					const x = 0.5 * ( event.touches[ 0 ].pageX + event.touches[ 1 ].pageX );
					const y = 0.5 * ( event.touches[ 0 ].pageY + event.touches[ 1 ].pageY );
					panStart.set( x, y );

				}

			}

			function handleTouchStartDolly( event ) {

				const dx = event.touches[ 0 ].pageX - event.touches[ 1 ].pageX;
				const dy = event.touches[ 0 ].pageY - event.touches[ 1 ].pageY;
				const distance = Math.sqrt( dx * dx + dy * dy );
				dollyStart.set( 0, distance );

			}

			function handleTouchStartDollyPan( event ) {

				if ( scope.enableZoom ) handleTouchStartDolly( event );
				if ( scope.enablePan ) handleTouchStartPan( event );

			}

			function handleTouchStartDollyRotate( event ) {

				if ( scope.enableZoom ) handleTouchStartDolly( event );
				if ( scope.enableRotate ) handleTouchStartRotate( event );

			}

			function handleTouchMoveRotate( event ) {

				if ( event.touches.length == 1 ) {

					rotateEnd.set( event.touches[ 0 ].pageX, event.touches[ 0 ].pageY );

				} else {

					const x = 0.5 * ( event.touches[ 0 ].pageX + event.touches[ 1 ].pageX );
					const y = 0.5 * ( event.touches[ 0 ].pageY + event.touches[ 1 ].pageY );
					rotateEnd.set( x, y );

				}

				rotateDelta.subVectors( rotateEnd, rotateStart ).multiplyScalar( scope.rotateSpeed );
				const element = scope.domElement;
				rotateLeft( 2 * Math.PI * rotateDelta.x / element.clientHeight ); // yes, height

				rotateUp( 2 * Math.PI * rotateDelta.y / element.clientHeight );
				rotateStart.copy( rotateEnd );

			}

			function handleTouchMovePan( event ) {

				if ( event.touches.length == 1 ) {

					panEnd.set( event.touches[ 0 ].pageX, event.touches[ 0 ].pageY );

				} else {

					const x = 0.5 * ( event.touches[ 0 ].pageX + event.touches[ 1 ].pageX );
					const y = 0.5 * ( event.touches[ 0 ].pageY + event.touches[ 1 ].pageY );
					panEnd.set( x, y );

				}

				panDelta.subVectors( panEnd, panStart ).multiplyScalar( scope.panSpeed );
				pan( panDelta.x, panDelta.y );
				panStart.copy( panEnd );

			}

			function handleTouchMoveDolly( event ) {

				const dx = event.touches[ 0 ].pageX - event.touches[ 1 ].pageX;
				const dy = event.touches[ 0 ].pageY - event.touches[ 1 ].pageY;
				const distance = Math.sqrt( dx * dx + dy * dy );
				dollyEnd.set( 0, distance );
				dollyDelta.set( 0, Math.pow( dollyEnd.y / dollyStart.y, scope.zoomSpeed ) );
				dollyOut( dollyDelta.y );
				dollyStart.copy( dollyEnd );

			}

			function handleTouchMoveDollyPan( event ) {

				if ( scope.enableZoom ) handleTouchMoveDolly( event );
				if ( scope.enablePan ) handleTouchMovePan( event );

			}

			function handleTouchMoveDollyRotate( event ) {

				if ( scope.enableZoom ) handleTouchMoveDolly( event );
				if ( scope.enableRotate ) handleTouchMoveRotate( event );

			}

			function handleTouchEnd( ) { // no-op
			} //
			// event handlers - FSM: listen for events and reset state
			//


			function onPointerDown( event ) {

				if ( scope.enabled === false ) return;

				switch ( event.pointerType ) {

					case 'mouse':
					case 'pen':
						onMouseDown( event );
						break;
        // TODO touch

				}

			}

			function onPointerMove( event ) {

				if ( scope.enabled === false ) return;

				switch ( event.pointerType ) {

					case 'mouse':
					case 'pen':
						onMouseMove( event );
						break;
        // TODO touch

				}

			}

			function onPointerUp( event ) {

				switch ( event.pointerType ) {

					case 'mouse':
					case 'pen':
						onMouseUp( event );
						break;
        // TODO touch

				}

			}

			function onMouseDown( event ) {

				// Prevent the browser from scrolling.
				event.preventDefault(); // Manually set the focus since calling preventDefault above
				// prevents the browser from setting it automatically.

				scope.domElement.focus ? scope.domElement.focus() : window.focus();
				let mouseAction;

				switch ( event.button ) {

					case 0:
						mouseAction = scope.mouseButtons.LEFT;
						break;

					case 1:
						mouseAction = scope.mouseButtons.MIDDLE;
						break;

					case 2:
						mouseAction = scope.mouseButtons.RIGHT;
						break;

					default:
						mouseAction = - 1;

				}

				switch ( mouseAction ) {

					case THREE.MOUSE.DOLLY:
						if ( scope.enableZoom === false ) return;
						handleMouseDownDolly( event );
						state = STATE.DOLLY;
						break;

					case THREE.MOUSE.ROTATE:
						if ( event.ctrlKey || event.metaKey || event.shiftKey ) {

							if ( scope.enablePan === false ) return;
							handleMouseDownPan( event );
							state = STATE.PAN;

						} else {

							if ( scope.enableRotate === false ) return;
							handleMouseDownRotate( event );
							state = STATE.ROTATE;

						}

						break;

					case THREE.MOUSE.PAN:
						if ( event.ctrlKey || event.metaKey || event.shiftKey ) {

							if ( scope.enableRotate === false ) return;
							handleMouseDownRotate( event );
							state = STATE.ROTATE;

						} else {

							if ( scope.enablePan === false ) return;
							handleMouseDownPan( event );
							state = STATE.PAN;

						}

						break;

					default:
						state = STATE.NONE;

				}

				if ( state !== STATE.NONE ) {

					scope.domElement.ownerDocument.addEventListener( 'pointermove', onPointerMove );
					scope.domElement.ownerDocument.addEventListener( 'pointerup', onPointerUp );
					scope.dispatchEvent( _startEvent );

				}

			}

			function onMouseMove( event ) {

				if ( scope.enabled === false ) return;
				event.preventDefault();

				switch ( state ) {

					case STATE.ROTATE:
						if ( scope.enableRotate === false ) return;
						handleMouseMoveRotate( event );
						break;

					case STATE.DOLLY:
						if ( scope.enableZoom === false ) return;
						handleMouseMoveDolly( event );
						break;

					case STATE.PAN:
						if ( scope.enablePan === false ) return;
						handleMouseMovePan( event );
						break;

				}

			}

			function onMouseUp( event ) {

				scope.domElement.ownerDocument.removeEventListener( 'pointermove', onPointerMove );
				scope.domElement.ownerDocument.removeEventListener( 'pointerup', onPointerUp );
				if ( scope.enabled === false ) return;
				handleMouseUp( event );
				scope.dispatchEvent( _endEvent );
				state = STATE.NONE;

			}

			function onMouseWheel( event ) {

				if ( scope.enabled === false || scope.enableZoom === false || state !== STATE.NONE && state !== STATE.ROTATE ) return;
				event.preventDefault();
				scope.dispatchEvent( _startEvent );
				handleMouseWheel( event );
				scope.dispatchEvent( _endEvent );

			}

			function onKeyDown( event ) {

				if ( scope.enabled === false || scope.enablePan === false ) return;
				handleKeyDown( event );

			}

			function onTouchStart( event ) {

				if ( scope.enabled === false ) return;
				event.preventDefault(); // prevent scrolling

				switch ( event.touches.length ) {

					case 1:
						switch ( scope.touches.ONE ) {

							case THREE.TOUCH.ROTATE:
								if ( scope.enableRotate === false ) return;
								handleTouchStartRotate( event );
								state = STATE.TOUCH_ROTATE;
								break;

							case THREE.TOUCH.PAN:
								if ( scope.enablePan === false ) return;
								handleTouchStartPan( event );
								state = STATE.TOUCH_PAN;
								break;

							default:
								state = STATE.NONE;

						}

						break;

					case 2:
						switch ( scope.touches.TWO ) {

							case THREE.TOUCH.DOLLY_PAN:
								if ( scope.enableZoom === false && scope.enablePan === false ) return;
								handleTouchStartDollyPan( event );
								state = STATE.TOUCH_DOLLY_PAN;
								break;

							case THREE.TOUCH.DOLLY_ROTATE:
								if ( scope.enableZoom === false && scope.enableRotate === false ) return;
								handleTouchStartDollyRotate( event );
								state = STATE.TOUCH_DOLLY_ROTATE;
								break;

							default:
								state = STATE.NONE;

						}

						break;

					default:
						state = STATE.NONE;

				}

				if ( state !== STATE.NONE ) {

					scope.dispatchEvent( _startEvent );

				}

			}

			function onTouchMove( event ) {

				if ( scope.enabled === false ) return;
				event.preventDefault(); // prevent scrolling

				switch ( state ) {

					case STATE.TOUCH_ROTATE:
						if ( scope.enableRotate === false ) return;
						handleTouchMoveRotate( event );
						scope.update();
						break;

					case STATE.TOUCH_PAN:
						if ( scope.enablePan === false ) return;
						handleTouchMovePan( event );
						scope.update();
						break;

					case STATE.TOUCH_DOLLY_PAN:
						if ( scope.enableZoom === false && scope.enablePan === false ) return;
						handleTouchMoveDollyPan( event );
						scope.update();
						break;

					case STATE.TOUCH_DOLLY_ROTATE:
						if ( scope.enableZoom === false && scope.enableRotate === false ) return;
						handleTouchMoveDollyRotate( event );
						scope.update();
						break;

					default:
						state = STATE.NONE;

				}

			}

			function onTouchEnd( event ) {

				if ( scope.enabled === false ) return;
				handleTouchEnd( event );
				scope.dispatchEvent( _endEvent );
				state = STATE.NONE;

			}

			function onContextMenu( event ) {

				if ( scope.enabled === false ) return;
				event.preventDefault();

			} //


			scope.domElement.addEventListener( 'contextmenu', onContextMenu );
			scope.domElement.addEventListener( 'pointerdown', onPointerDown );
			scope.domElement.addEventListener( 'wheel', onMouseWheel, {
				passive: false
			} );
			scope.domElement.addEventListener( 'touchstart', onTouchStart, {
				passive: false
			} );
			scope.domElement.addEventListener( 'touchend', onTouchEnd );
			scope.domElement.addEventListener( 'touchmove', onTouchMove, {
				passive: false
			} ); // force an update at start

			this.update();

		}

	} // This set of controls performs orbiting, dollying (zooming), and panning.
	// Unlike TrackballControls, it maintains the "up" direction object.up (+Y by default).
	// This is very similar to OrbitControls, another set of touch behavior
	//
	//    Orbit - right mouse, or left mouse + ctrl/meta/shiftKey / touch: two-finger rotate
	//    Zoom - middle mouse, or mousewheel / touch: two-finger spread or squish
	//    Pan - left mouse, or arrow keys / touch: one-finger move


	class MapControls extends OrbitControls {

		constructor( object, domElement ) {

			super( object, domElement );
			this.screenSpacePanning = false; // pan orthogonal to world-space direction camera.up

			this.mouseButtons.LEFT = THREE.MOUSE.PAN;
			this.mouseButtons.RIGHT = THREE.MOUSE.ROTATE;
			this.touches.ONE = THREE.TOUCH.PAN;
			this.touches.TWO = THREE.TOUCH.DOLLY_ROTATE;

		}

	}

	THREE.MapControls = MapControls;
	THREE.OrbitControls = OrbitControls;

} )();

/* ===== core/kit ===== */
/* Numbers, screens, materials and the reader for the modelled parts in /assets. */
(function () {
  const LAB = window.LAB = window.LAB || {}, T = THREE, K = LAB.kit = {}, AS = window.LAB_ASSETS, { PI } = Math;
  LAB.tabs = [];
  const rawHex = T.Color.prototype.setHex; T.Color.prototype.setHex = function (h) { return rawHex.call(this, h).convertSRGBToLinear(); }; // colours are given in sRGB, light is computed in linear
  const clamp = K.clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  K.lerp = (a, b, t) => a + (b - a) * t; K.smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  K.rng = (a = 7) => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const memo = {}; K.once = (key, make) => memo[key] || (memo[key] = make());
  LAB.fmt = (v, d = 1) => { const s = v.toFixed(d); return (+s === 0 ? s.replace('-', '') : s).replace('-', '−'); };
  K.mesh = (g, m, pos, shadow = true) => { const o = new T.Mesh(g, m); if (pos) o.position.set(...pos); o.castShadow = shadow; o.receiveShadow = true; return o; };

  /* ---------- modelled parts ---------- */
  const bytes = s => { const b = atob(s), n = b.length, a = new Uint8Array(n); for (let i = 0; i < n; i++) a[i] = b.charCodeAt(i); return a.buffer; };
  const geoOf = d => {
    if (d._g) return d._g; const p = new Uint16Array(bytes(d.p)), n = p.length / 3, P = new Float32Array(n * 3), nr = new Int8Array(bytes(d.n)), N = new Int8Array(n * 4), ao = new Uint8Array(bytes(d.a)), O = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { P[3 * i + k] = d.lo[k] + p[3 * i + k] / 65535 * d.sp[k]; N[4 * i + k] = nr[3 * i + k]; } O[4 * i] = ao[i]; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.InterleavedBufferAttribute(new T.InterleavedBuffer(N, 4), 3, 0, true)); g.setAttribute('ao', new T.InterleavedBufferAttribute(new T.InterleavedBuffer(O, 4), 1, 0, true));
    g.setIndex(new T.BufferAttribute(d.b ? new Uint32Array(bytes(d.i)) : new Uint16Array(bytes(d.i)), 1)); g.computeBoundingSphere(); g.userData.shared = true; d.p = d.n = d.a = d.i = null; return d._g = g;
  };

  /* ---------- materials ----------
     patch(material, id, {u: uniforms, vh/v: vertex code, fh/f: colour code, end: final code}) can be used several times on one material. */
  const patch = K.patch = (m, id, o) => {
    const L = m.userData.px = (m.userData.px || []).concat([[id, o]]);
    m.onBeforeCompile = sh => { for (const [, q] of L) { Object.assign(sh.uniforms, q.u || {}); const V = (a, b) => { sh.vertexShader = sh.vertexShader.replace(a, b); }, F = (a, b) => { sh.fragmentShader = sh.fragmentShader.replace(a, b); };
      if (q.vh) V('#include <common>', '#include <common>\n' + q.vh); if (q.vn) V('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + q.vn); if (q.v) V('#include <begin_vertex>', '#include <begin_vertex>\n' + q.v); if (q.fh) F('#include <common>', '#include <common>\n' + q.fh); if (q.f) F('#include <color_fragment>', '#include <color_fragment>\n' + q.f); if (q.r) F('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + q.r); if (q.pre) F('#include <tonemapping_fragment>', q.pre + '\n#include <tonemapping_fragment>'); if (q.end) F('#include <dithering_fragment>', '#include <dithering_fragment>\n' + q.end); } };
    m.customProgramCacheKey = () => L.map(q => q[0]).join('|'); return m;
  };
  /* soft shading that was calculated in Blender for each corner of the model */
  const shade = m => patch(m, 'ao', { vh: 'attribute float ao;varying float vAo;', v: 'vAo=ao;', fh: 'varying float vAo;', pre: 'gl_FragColor.rgb*=mix(vec3(.10,.115,.14),vec3(1.),pow(vAo,.85));' });
  /* wood: growth rings and fibres drawn from the position inside the block, so the pattern fits on all sides */
  const NOISE = 'float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}';
  const wood = (m, a, b, ring, amt, streak) => { const A = new T.Color(a), B = new T.Color(b), v = c => `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; return patch(m, 'wood' + a + ring, { vh: 'varying vec3 vPw;', v: 'vPw=position;', fh: 'varying vec3 vPw;' + NOISE, f: `{vec3 q=vPw*vec3(1.3,1.,1.);float w=n3(q*vec3(1.6,5.,5.))*${streak.toFixed(2)};float x=(q.y+q.z*.35)*${ring.toFixed(1)}+w*6.;float k=.5+.5*sin(x*6.2832);float fw=fwidth(x);k=mix(k,.5,smoothstep(.35,.9,fw));float fi=n3(vPw*vec3(9.,240.,240.));fi=mix(fi,.5,smoothstep(.3,1.,fwidth(vPw.y*240.)+fwidth(vPw.z*240.)));float s=n3(q*vec3(1.1,16.,16.)+7.);diffuseColor.rgb=mix(${v(A)},${v(B)},clamp(pow(k,2.)*${amt.toFixed(2)}+(fi-.5)*.35+(s-.4)*.55,0.,1.));}` }); };
  /* clear glass on white: nearly invisible face-on, darker towards its edges, bright where it reflects a lamp */
  const glass = K.glass = (m, base, edge, pw = 2.2) => patch(m, 'glass' + base + edge + pw, { pre: `{float fr=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),${pw.toFixed(2)});float sp=dot(reflectedLight.directSpecular+reflectedLight.indirectSpecular,vec3(.333));vec3 tint=mix(diffuse,diffuse*.30,fr);float a=mix(${base.toFixed(3)},${edge.toFixed(3)},fr);float w=clamp(sp*.42,0.,.75);gl_FragColor=vec4(mix(tint,vec3(1.25),w/(w+a+1e-4)),clamp(a+w*(1.-a),0.,1.));}` });
  const P = o => new T.MeshPhysicalMaterial(o), S = o => new T.MeshStandardMaterial(o), D2 = T.DoubleSide;
  const MAT = {
    satin: () => S({ color: 0xf4f6f8, roughness: .34 }), white: () => P({ color: 0xeef1f3, roughness: .33, clearcoat: .6, clearcoatRoughness: .10 }), dark: () => S({ color: 0x20262d, roughness: .42, metalness: .35 }), black: () => S({ color: 0x121417, roughness: .62 }),
    steel: () => S({ color: 0xb9c1c8, roughness: .24, metalness: 1 }), chrome: () => S({ color: 0xdfe4e8, roughness: .075, metalness: 1 }), brass: () => S({ color: 0xd9ae55, roughness: .22, metalness: 1 }), bronze: () => S({ color: 0xc98d4e, roughness: .28, metalness: 1 }), copper: () => S({ color: 0xd9793f, roughness: .25, metalness: 1 }),
    red: () => P({ color: 0xdc143c, roughness: .42, clearcoat: .4, clearcoatRoughness: .2 }), felt: () => S({ color: 0xc9304a, roughness: .95 }), rubber: () => S({ color: 0x24272b, roughness: .72 }), glow: () => new T.MeshBasicMaterial({ color: 0x12b5d6, toneMapped: false }),
    spruce: () => wood(P({ roughness: .36, clearcoat: .55, clearcoatRoughness: .12 }), 0xecc88c, 0xc08a4a, 62, .40, .25), rosewood: () => wood(P({ roughness: .34, clearcoat: .7, clearcoatRoughness: .08 }), 0x6b3420, 0x2f150d, 30, .42, .45), mahogany: () => wood(P({ roughness: .4, clearcoat: .4, clearcoatRoughness: .15 }), 0x9b5630, 0x5b2a17, 24, .5, .6), walnut: () => wood(P({ roughness: .42, clearcoat: .35, clearcoatRoughness: .2 }), 0x8a5a36, 0x54321d, 52, .55, .5), maple: () => wood(S({ roughness: .5 }), 0xe6c79a, 0xc79a62, 22, .4, .6), ebony: () => wood(S({ roughness: .38 }), 0x2a211e, 0x120e0d, 40, .5, .5),
    ivory: () => P({ color: 0xf3ead6, roughness: .35, clearcoat: .4 }), pearl: () => P({ color: 0xf4f7f5, roughness: .12, clearcoat: 1 }), tortoise: () => patch(P({ color: 0x3a1a10, roughness: .15, clearcoat: 1, clearcoatRoughness: .04 }), 'tort', { vh: 'varying vec3 vPw;', v: 'vPw=position;', fh: 'varying vec3 vPw;' + NOISE, f: 'diffuseColor.rgb=mix(vec3(.035,.010,.006),vec3(.42,.12,.03),smoothstep(.45,.75,n3(vPw*34.)*.7+n3(vPw*90.)*.3));' }),
    lacquer: () => patch(P({ color: 0x1660d8, roughness: .34, metalness: .35, clearcoat: 1, clearcoatRoughness: .04 }), 'flake', { vh: 'varying vec3 vPw;', v: 'vPw=position;', fh: 'varying vec3 vPw;' + NOISE, f: 'diffuseColor.rgb*=.75+.9*step(.86,h3(floor(vPw*420.)))*(1.-smoothstep(.4,1.4,fwidth(vPw.y*420.)));' }),
    paper: () => S({ color: 0x2b3036, roughness: .82 }), ferrite: () => S({ color: 0x33373c, roughness: .7, metalness: .2 }), spider: () => S({ color: 0xd8a23a, roughness: .85 }),
    cartilage: () => P({ color: 0xdfe6e6, roughness: .38, clearcoat: .5, clearcoatRoughness: .25 }), mucosa: () => P({ color: 0xd4837c, roughness: .42, clearcoat: .5, clearcoatRoughness: .25 }), lung: () => P({ color: 0xe0a19b, roughness: .5, transparent: true, opacity: .8 }), voicebox: () => S({ color: 0xdc143c, emissive: 0xdc143c, emissiveIntensity: .35, roughness: .4 }),
    blue: () => P({ color: 0x1f74d6, roughness: .4, clearcoat: .4 }), yellow: () => S({ color: 0xffc20e, roughness: .5 }), paperc: () => S({ color: 0xf1e9d8, roughness: .8 }), gravel: () => patch(S({ color: 0xb7aa98, roughness: .8 }), 'grav', { vh: 'varying vec3 vPw;', v: 'vPw=position;', fh: 'varying vec3 vPw;' + NOISE, f: 'diffuseColor.rgb*=.45+.95*n3(vPw*26.);' }),
    suit: () => patch(S({ color: 0xe9ebec, roughness: .86 }), 'cloth', { vh: 'varying vec3 vPw;', v: 'vPw=position;', fh: 'varying vec3 vPw;' + NOISE, f: 'diffuseColor.rgb*=.90+.12*n3(vPw*60.)-.22*smoothstep(.34,.03,vPw.y)*n3(vPw*22.);' }), suitw: () => P({ color: 0xf2f4f5, roughness: .4, clearcoat: .4, clearcoatRoughness: .2 }), boot: () => S({ color: 0x8d949b, roughness: .8 }), visor: () => P({ color: 0xf0a92e, roughness: .06, metalness: 1, clearcoat: 1, clearcoatRoughness: .02 }),
    regolith: () => patch(S({ color: 0x6f6e6d, roughness: .97 }), 'rego', { vh: 'varying vec3 vPw;', v: 'vPw=position;', fh: 'varying vec3 vPw;' + NOISE, f: 'diffuseColor.rgb*=.52+.42*n3(vPw*14.)+.34*n3(vPw*75.)+.22*n3(vPw*260.);' }), bulb: () => S({ color: 0xdfe5e8, roughness: .3 }),
    glass: () => glass(S({ color: 0xa9cdd3, roughness: .03, transparent: true, depthWrite: false, side: D2 }), .035, .62), clear: () => glass(S({ color: 0x8fb9d6, roughness: .06, transparent: true, depthWrite: false }), .07, .72, 1.7), water: () => glass(S({ color: 0x58b4dc, roughness: .03, transparent: true, depthWrite: false }), .34, .72, 1.6)
  }, SHADED = n => !['glass', 'clear', 'glow', 'water'].includes(n), MC = {};
  K.material = n => MC[n] || (MC[n] = (() => { const m = MAT[n](); m.name = n; return SHADED(n) ? shade(m) : m; })());
  K.fresh = n => { const m = MAT[n](); return SHADED(n) ? shade(m) : m; }; // own copy, for parts that bend
  K.shade = shade;
  /* One movable part as a group of meshes, one per material. swap = { material name: replacement } */
  K.part = (set, part, swap = {}) => { const g = new T.Group(); for (const [n, d] of Object.entries(AS[set].geo[part])) { const m = swap[n] || K.material(n), x = K.mesh(geoOf(d), m, null, !m.transparent && n !== 'glow'); x.name = n; if (n === 'screen' && !x.geometry.attributes.uv) { const p = x.geometry.attributes.position, B = LAB_ASSETS[set].geo[part][n], q = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { q[2 * i] = (p.getX(i) - B.lo[0]) / B.sp[0]; q[2 * i + 1] = (p.getY(i) - B.lo[1]) / B.sp[1]; } x.geometry.setAttribute('uv', new T.BufferAttribute(q, 2)); } if (m.transparent) { x.renderOrder = 4; x.receiveShadow = false; if (m.side === T.DoubleSide && !swap[n]) { /* far side first, near side after it */ x.material = K.once('b' + n, () => { const q = MAT[n](); q.side = T.BackSide; return q; }); const y = x.clone(); y.material = K.once('f' + n, () => { const q = MAT[n](); q.side = T.FrontSide; return q; }); x.renderOrder = 2; y.renderOrder = 6; g.add(y); } } g.add(x); } return g; };
  /* Soft contact shadow, calculated in Blender */
  K.contact = set => K.once('ct' + set, () => { const c = AS[set].ct, d = new Uint8Array(bytes(c.d)), n = c.n, t = new T.DataTexture(d, n, n, T.LuminanceFormat); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; const [a, b, e, f] = c.r, m = new T.Mesh(new T.PlaneGeometry(b - a, f - e).rotateX(-PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { t: { value: t } }, vertexShader: 'varying vec2 u;void main(){u=vec2(uv.x,1.-uv.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform sampler2D t;void main(){vec2 e=smoothstep(vec2(0.),vec2(.22),u)*smoothstep(vec2(0.),vec2(.22),1.-u);gl_FragColor=vec4(.05,.08,.12,(1.-texture2D(t,u).r)*e.x*e.y*.8);}' })); m.position.set((a + b) / 2, .0008, (e + f) / 2); m.renderOrder = 1; return m; }).clone();

  /* ---------- screens ---------- */
  const txt = LAB.txt = (g, s, x, y, px, c = '#e6f1f6', wt = 600, al = 'center') => { g.font = `${wt} ${px}px system-ui,"Segoe UI",sans-serif`; g.fillStyle = c; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(s, x, y); };
  K.screen = (px, py) => { const c = document.createElement('canvas'); c.width = px; c.height = py; const g = c.getContext('2d'), t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; const m = new T.MeshBasicMaterial({ map: t, toneMapped: false }); let key = null; m.set = (k, draw) => { if (k === key) return; key = k; g.fillStyle = '#071521'; g.fillRect(0, 0, px, py); draw(g, px, py); t.needsUpdate = true; }; return m; };
  LAB.C = { K: '#5aa9ff', P: '#5fe3cb', H: '#ff6a76', E: '#ffc24a', T: '#e6f1f6', M: '#93adba' };
})();
/* ===== core/engine ===== */
/* One renderer for all tabs: plain white space, studio lighting, soft shadows, a faint reflection in the plinth, full 360 degree orbit. */
(function () {
  const T = THREE, K = LAB.kit, E = LAB.engine = { dirty: true, adaptive: true, stats: {} };
  let R, cam, ctl, canvas, box, overlay, sim = null, W = 1, H = 1, pr = 1, lvl = 0, zoomTo = null, flying = null, moved = false, env, mirCam, mirRT;
  const v = new T.Vector3(), reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches; E.mirror = { tex: { value: null }, mat: { value: new T.Matrix4() }, on: { value: 0 } };
  /* Photo studio: bright walls with large lamps, and dark panels that give metal and glass their contrast. */
  function studio() {
    const s = new T.Scene(), b = (c, i, w, h, d, x, y, z) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide, toneMapped: false })); m.position.set(x, y, z); s.add(m); };
    b(0xe9eef4, .62, 20, 12, 20, 0, 4, 0); b(0xf2f4f6, .80, 19.8, .1, 19.8, 0, -1.9, 0); b(0xffffff, 7, 6, .1, 5, -1, 9.6, 2); b(0xfff4e6, 8, .1, 5, 3.2, -9.6, 4.5, 3); b(0xeaf4ff, 5, .1, 6, 2.2, 9.6, 4, -2); b(0xffffff, 5, 3.4, 5, .1, 3.5, 4.5, 9.6); b(0xffffff, 4, 3, 5, .1, -4, 4, -9.6);
    for (const [x, z, w, d] of [[-9.4, -2.6, .1, 3.4], [9.4, 3.4, .1, 3.6], [-3.4, 9.4, 3.6, .1], [2.4, -9.4, 4.2, .1]]) b(0x1b2530, .8, w, 9, d, x, 3, z);
    const pm = new T.PMREMGenerator(R), t = pm.fromScene(s, .012).texture; pm.dispose(); s.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); return t;
  }
  E.init = (cv, stage, ov) => {
    canvas = cv; box = stage; overlay = ov; R = E.renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false }); R.setClearColor(0xffffff, 1); R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.12; R.outputEncoding = T.sRGBEncoding; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.info.autoReset = false;
    pr = Math.min(1.5, Math.max(1, window.devicePixelRatio || 1)); if (pr < 1.5) pr = 1.5; /* also on ordinary screens, so that thin edges stay smooth; E.tune lowers it on slow devices */
    cam = E.camera = new T.PerspectiveCamera(28, 1, .1, 100); ctl = E.controls = new T.OrbitControls(cam, canvas); ctl.enableDamping = true; ctl.dampingFactor = .09; ctl.rotateSpeed = .6; ctl.panSpeed = .7; ctl.zoomSpeed = .8; ctl.addEventListener('start', () => { moved = true; zoomTo = null; flying = null; }); ctl.addEventListener('change', () => { E.dirty = true; });
    mirCam = new T.PerspectiveCamera(); mirRT = new T.WebGLRenderTarget(4, 4, { minFilter: T.LinearFilter, magFilter: T.LinearFilter, format: T.RGBAFormat }); mirRT.texture.encoding = T.sRGBEncoding; E.mirror.tex.value = mirRT.texture; env = studio();
    new ResizeObserver(() => E.resize()).observe(box); canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); E.lost = true; }); canvas.addEventListener('webglcontextrestored', () => { E.lost = false; env = studio(); E.scenes.forEach(s => { s.environment = env; }); E.dirty = true; });
    let dn = null; canvas.addEventListener('pointerdown', e => { dn = [e.clientX, e.clientY, performance.now()]; }); window.addEventListener('pointerup', e => { if (!dn) return; const q = dn; dn = null; if (Math.hypot(e.clientX - q[0], e.clientY - q[1]) < 6 && performance.now() - q[2] < 500 && e.target === canvas) tap(e); }); E.resize();
  };
  /* A tap on a model: the open tab decides what happens. */
  const ray = new T.Raycaster(); ray.params.Line.threshold = .02;
  function tap(e) { if (!sim || !sim.tap) return; const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; cam.updateMatrixWorld(); ray.setFromCamera({ x: x / r.width * 2 - 1, y: 1 - y / r.height * 2 }, cam); const L = sim.targets ? sim.targets() : [], hit = L.length && ray.intersectObjects(L, true).find(h => { for (let o = h.object; o; o = o.parent) if (!o.visible) return false; return true; }); sim.tap(!!hit, p => { v.set(...p).project(cam); return Math.hypot((v.x * .5 + .5) * W - x, (-v.y * .5 + .5) * H - y); }); }
  E.scenes = new Set();
  E.stage = () => {
    const s = new T.Scene(), root = new T.Group(); s.environment = env; E.scenes.add(s); s.add(root); const k = new T.DirectionalLight(0xfff6ea, 1.9); k.position.set(-1.7, 4.4, 2.6); k.target.position.set(0, .4, 0); s.add(k.target, k); k.castShadow = true; k.shadow.mapSize.set(2048, 2048); const c = k.shadow.camera; c.left = -2.1; c.right = 2.1; c.top = 2.0; c.bottom = -2.0; c.near = 1.5; c.far = 9; k.shadow.bias = -.0005; k.shadow.normalBias = .006; k.shadow.radius = 4;
    const f = new T.DirectionalLight(0xe6f0ff, .5); f.position.set(3, 2.2, -3.2); s.add(f);
    /* floor: the page white, darker only where the plinth keeps light away */
    const fl = new T.Mesh(new T.PlaneGeometry(9, 9).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 p;void main(){vec2 q=p-vec2(.10,-.12);float d=length(q)-1.72;float a=.30*exp(-max(d,0.)*14.)+.055*exp(-max(d,0.)*3.2);a*=smoothstep(4.4,3.,length(p));gl_FragColor=vec4(.16,.22,.30,a);}' })); fl.position.y = -.1; fl.renderOrder = -2; s.add(fl);
    return { scene: s, root };
  };
  /* The polished plinth shows a faint, soft reflection of what stands on it. */
  E.polish = m => K.patch(m, 'mir', { u: { mTex: E.mirror.tex, mMat: E.mirror.mat, mOn: E.mirror.on }, vh: 'uniform mat4 mMat;varying vec4 vMir;varying vec3 vWp;', v: 'vWp=(modelMatrix*vec4(position,1.)).xyz;vMir=mMat*vec4(vWp,1.);', fh: 'uniform sampler2D mTex;uniform float mOn;varying vec4 vMir;varying vec3 vWp;', end: 'if(mOn>.5&&vWp.y>-.0025){vec2 q=vMir.xy/vMir.w;vec4 r=vec4(0.);float w=0.;for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){float g=exp(-float(i*i+j*j)*.3);r+=texture2D(mTex,q+vec2(float(i),float(j)*1.4)*.0016)*g;w+=g;}r/=w;float f=1.-abs(normalize(vViewPosition).y);gl_FragColor.rgb=mix(gl_FragColor.rgb,r.rgb/max(r.a,.001),r.a*.17);}' });
  function drawMirror() {
    const t = ctl.target, c = cam.position; mirCam.fov = cam.fov * 1.1; mirCam.aspect = cam.aspect; mirCam.near = cam.near; mirCam.far = cam.far; mirCam.updateProjectionMatrix(); mirCam.position.set(c.x, -c.y, c.z); mirCam.up.set(0, 1, 0).applyQuaternion(cam.quaternion); mirCam.up.y *= -1; mirCam.lookAt(t.x, -t.y, t.z); mirCam.updateMatrixWorld();
    E.mirror.mat.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(mirCam.projectionMatrix).multiply(mirCam.matrixWorldInverse); const h = sim.hide.filter(o => o.visible); h.forEach(o => { o.visible = false; }); const fl = sim.scene.children.filter(o => o.renderOrder === -2); fl.forEach(o => { o.visible = false; }); R.setClearColor(0xffffff, 0); R.setRenderTarget(mirRT); R.clear(); R.render(sim.scene, mirCam); R.setRenderTarget(null); R.setClearColor(0xffffff, 1); h.concat(fl).forEach(o => { o.visible = true; });
  }
  E.setSim = s => { sim = s; overlay.textContent = ''; moved = false; if (s) { s.labels.forEach(l => { l.el = null; }); E.home(true); } E.dirty = true; };
  const insets = () => H < 420 ? [42, 44] : [40, 48];
  function homePose() { const c = sim.cam, [a, b] = insets(), asp = W / H, n = K.clamp((1.25 - asp) / .6, 0, 1); cam.fov = K.lerp(28, 40, n); const tv = Math.tan(cam.fov * Math.PI / 360), w = K.lerp(c.w, c.wNarrow || c.w, n), d = Math.max(w / 2 / (tv * asp), c.h / 2 / (tv * (H - a - b) / H)), t = new T.Vector3(...c.target); if (n > .5 && c.tNarrow) t.set(...c.tNarrow); return { t, p: new T.Vector3(...c.dir).normalize().multiplyScalar(d).add(t), d }; }
  E.home = now => { if (!sim) return; const q = homePose(); moved = false; zoomTo = null; ctl.minDistance = q.d * .22; ctl.maxDistance = q.d * 1.9; ctl.minPolarAngle = .03; ctl.maxPolarAngle = 1.55; if (now || reduced()) { ctl.target.copy(q.t); cam.position.copy(q.p); ctl.update(); flying = null; } else flying = { u: 0, p0: cam.position.clone(), t0: ctl.target.clone(), ...q }; E.dirty = true; };
  E.zoom = k => { moved = true; flying = null; const d = cam.position.distanceTo(ctl.target); zoomTo = K.clamp((zoomTo || d) * k, ctl.minDistance, ctl.maxDistance); E.dirty = true; };
  E.orbit = (da, dp) => { moved = true; flying = null; const o = cam.position.clone().sub(ctl.target), s = new T.Spherical().setFromVector3(o); s.theta += da; s.phi = K.clamp(s.phi + dp, ctl.minPolarAngle, ctl.maxPolarAngle); cam.position.copy(ctl.target).add(o.setFromSpherical(s)); E.dirty = true; };
  E.resize = () => { if (!R) return; const r = box.getBoundingClientRect(); W = Math.max(2, Math.round(r.width)); H = Math.max(2, Math.round(r.height)); R.setPixelRatio(pr); R.setSize(W, H, false); mirRT.setSize(Math.round(W * pr) >> 1, Math.round(H * pr) >> 1); if (sim && !moved) E.home(true); E.dirty = true; if (sim) E.render(); };
  E.cameraTick = dt => {
    if (flying) { flying.u = Math.min(1, flying.u + dt / .6); const k = K.smooth(flying.u); /* swing round the model instead of flying through it */ const a = new T.Spherical().setFromVector3(flying.p0.clone().sub(flying.t0)), b = new T.Spherical().setFromVector3(flying.p.clone().sub(flying.t)); let d = b.theta - a.theta; d -= Math.round(d / 6.28318531) * 6.28318531; ctl.target.lerpVectors(flying.t0, flying.t, k); cam.position.setFromSpherical(new T.Spherical(K.lerp(a.radius, b.radius, k), K.lerp(a.phi, b.phi, k), a.theta + d * k)).add(ctl.target); if (flying.u >= 1) flying = null; E.dirty = true; }
    if (zoomTo) { const o = cam.position.clone().sub(ctl.target), d = o.length(), n = reduced() ? zoomTo : d + (zoomTo - d) * Math.min(1, dt * 9); cam.position.copy(ctl.target).add(o.setLength(n)); if (Math.abs(n - zoomTo) < zoomTo * .002) zoomTo = null; E.dirty = true; }
    if (sim) { const p = .9, c = sim.cam.target, t = ctl.target, ox = t.x, oy = t.y, oz = t.z; t.set(K.clamp(ox, c[0] - p, c[0] + p), K.clamp(oy, .1, 1.5), K.clamp(oz, c[2] - p, c[2] + p)); cam.position.x += t.x - ox; cam.position.y += t.y - oy; cam.position.z += t.z - oz; }
    ctl.enableDamping = !flying; ctl.update(); if (cam.position.y < .03) { cam.position.y = .03; cam.lookAt(ctl.target); }
  };
  E.render = () => {
    if (!sim || E.lost) return; R.info.reset(); cam.aspect = W / H; const [a, b] = insets(), d = cam.position.distanceTo(ctl.target); cam.setViewOffset(W, H, 0, (b - a) / 2, W, H); cam.near = Math.max(.03, d * .06); cam.far = d + 9; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); const mir = lvl < 1; E.mirror.on.value = mir ? 1 : 0; R.shadowMap.autoUpdate = true; if (mir) { drawMirror(); R.shadowMap.autoUpdate = false; }
    R.render(sim.scene, cam); layoutLabels(); E.stats.calls = R.info.render.calls; E.stats.tris = R.info.render.triangles; E.dirty = false;
  };
  /* Labels are page text so they stay sharp; they are pushed apart when they would overlap. */
  function layoutLabels() {
    const act = [];
    for (const l of sim.labels) {
      let e = l.el; if (!e) { e = l.el = document.createElement('div'); e.className = 'lb ' + (l.cls || ''); e.innerHTML = '<b></b><i></i>'; overlay.appendChild(e); e._t = null; }
      const s = typeof l.text === 'function' ? l.text() : l.text; let show = !!s; if (show) { v.set(0, 0, 0); l.at(v); v.project(cam); show = v.z < 1 && Math.abs(v.x) < 1.02 && Math.abs(v.y) < 1; } if (e._s !== show) { e.style.display = show ? '' : 'none'; e._s = show; } if (!show) continue;
      if (e._t !== s) { e.firstChild.textContent = s; e._t = s; e._w = e.offsetWidth; e._h = e.firstChild.offsetHeight; } act.push({ e, x: (v.x * .5 + .5) * W, y: (-v.y * .5 + .5) * H, w: e._w, h: e._h, pr: l.pr || 0, lift: l.lift === undefined ? 12 : l.lift });
    }
    act.sort((a, b) => b.pr - a.pr || b.y - a.y); const put = [], cap = document.querySelector('.caption'), min = Math.max(44, cap ? cap.offsetTop + cap.offsetHeight + 4 : 0), max = H - 56;
    for (const a of act) {
      const cx = K.clamp(a.x, a.w / 2 + 6, W - a.w / 2 - 6), clash = ty => put.find(p => Math.abs(p.cx - cx) < (p.w + a.w) / 2 + 4 && ty < p.ty + p.h + 3 && ty + a.h + 3 > p.ty); let ty = Math.min(a.y - a.lift - a.h, max - a.h), n = 0, hit;
      do { hit = clash(ty); if (hit) ty = a.lift < 0 ? hit.ty + hit.h + 4 : hit.ty - a.h - 4; } while (hit && ++n < 12);
      if (ty < min || ty > max - a.h) { ty = K.clamp(ty, min, max - a.h); if (clash(ty)) { a.e.style.display = 'none'; a.e._s = false; continue; } }
      put.push({ cx, w: a.w, h: a.h, ty }); a.e.style.transform = `translate(${(cx - a.w / 2).toFixed(1)}px,${ty.toFixed(1)}px)`; const L = a.y - ty - a.h, i = a.e.lastChild; i.style.height = Math.max(0, L).toFixed(0) + 'px'; i.style.left = K.clamp(a.x - cx + a.w / 2, 4, a.w - 4).toFixed(0) + 'px';
    }
  }
  let acc = 0, cnt = 0; // step quality down on slow devices instead of dropping frames
  E.tune = ms => { if (!E.adaptive) return; acc += ms; if (++cnt < 45) return; const a = acc / cnt; acc = cnt = 0; if (a > 34 && lvl < 3) { lvl++; if (lvl === 2) { pr = 1; E.resize(); } if (lvl === 3) { pr = .75; E.scenes.forEach(s => s.traverse(o => { if (o.isDirectionalLight) o.castShadow = false; })); E.resize(); } E.dirty = true; } E.stats.level = lvl; };
  E.disposeSim = s => { E.scenes.delete(s.scene); s.scene.traverse(o => { if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); if (o.shadow && o.shadow.map) { o.shadow.map.dispose(); o.shadow.map = null; } }); (s.own || []).forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); };
})();
/* ===== core/sound ===== */
/* Real tones made in the browser. Their loudness follows the same vibration that moves the picture, at real speed. */
(function () {
  const Q = LAB.sound = { on: true, ready: false }; let C, out, voices = {}, cur = null;
  const osc = (type, f, to) => { const o = C.createOscillator(), g = C.createGain(); o.type = type; o.frequency.value = f; g.gain.value = 0; o.connect(g); g.connect(to); o.start(); return { o, g }; }, set = (p, v, k = .012) => p.setTargetAtTime(v, C.currentTime, k);
  const noise = () => { const b = C.createBuffer(1, C.sampleRate * 2, C.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = C.createBufferSource(); s.buffer = b; s.loop = true; s.start(); return s; }, filt = (t, f, q, to) => { const b = C.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  /* each voice: play(level 0..1, frequency, extra) is called on every frame */
  const make = {
    bell: () => { const m = [[1, .5], [1.98, .32], [2.94, .22], [4.1, .12]].map(([k, a]) => ({ k, a, v: osc('sine', 1180 * k, out) })); return { play(e, f, x = 1) { m.forEach((q, i) => set(q.v.g.gain, e * q.a * (.35 + .65 * x), .004)); }, off() { m.forEach(q => set(q.v.g.gain, 0)); } }; },
    knock: () => { const m = [[1, .7], [2.7, .3]].map(([k, a]) => ({ k, a, v: osc('sine', 600 * k, out) })); return { play(e, f) { m.forEach(q => { set(q.v.o.frequency, f * q.k, .002); set(q.v.g.gain, e * q.a, .003); }); }, off() { m.forEach(q => set(q.v.g.gain, 0)); } }; },
    voice: () => { const g = C.createGain(); g.gain.value = 0; const s = C.createOscillator(); s.type = 'sawtooth'; s.frequency.value = 120; s.connect(g); s.start(); [[730, 8, 1], [1090, 10, .55], [2440, 12, .25]].forEach(([f, q, a]) => { const k = C.createGain(); k.gain.value = a * 1.5; k.connect(out); g.connect(filt('bandpass', f, q, k)); }); const l = filt('lowpass', 260, .7, out); g.connect(l); return { play(e, f) { set(s.frequency, f * (1 + .006 * Math.sin(C.currentTime * 32)), .02); set(g.gain, e * .5); }, off() { set(g.gain, 0); } }; },
    breath: () => { const n = C.createGain(); n.gain.value = 0; noise().connect(n); n.connect(filt('lowpass', 700, .5, out)); return { play(e) { set(n.gain, e * .05, .05); }, off() { set(n.gain, 0); } }; },
    reed: () => { const g = C.createGain(); g.gain.value = 0; const s = C.createOscillator(); s.type = 'sawtooth'; s.connect(g); s.start(); const l = filt('lowpass', 2600, .5, out); g.connect(l); return { play(e, f) { s.frequency.value = f; set(g.gain, e * .45); }, off() { set(g.gain, 0); } }; },
    speaker: () => { const m = [1, 2, 3, 4].map(k => osc('sine', 110 * k, out)); return { play(e, f) { m.forEach((q, i) => { q.o.frequency.value = f * (i + 1); set(q.g.gain, e * [.6, .3, .16, .08][i]); }); }, off() { m.forEach(q => set(q.g.gain, 0)); } }; }
  };
  /* Browsers allow sound only after the first click or key press. */
  const wake = () => { if (Q.ready) { if (C.state === 'suspended') C.resume(); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; C = Q.ctx = new AC(); const k = C.createDynamicsCompressor(); out = C.createGain(); out.gain.value = Q.on ? .32 : 0; out.connect(k); k.connect(C.destination); Q.an = C.createAnalyser(); out.connect(Q.an); Q.ready = true; if (C.state === 'suspended') C.resume(); };
  ['pointerdown', 'keydown', 'touchend'].forEach(e => window.addEventListener(e, wake, { capture: true, passive: true }));
  Q.toggle = () => { Q.on = !Q.on; if (Q.ready) set(out.gain, Q.on ? .32 : 0, .02); };
  Q.play = (name, e, f, x) => { if (!Q.ready || C.state !== 'running') return; if (cur && cur !== name) voices[cur].off(); cur = name; if (!name) return; (voices[name] || (voices[name] = make[name]())).play(Math.max(0, e), f, x); };
  Q.hush = () => { if (cur && voices[cur]) voices[cur].off(); cur = null; };
})();
/* ===== models/rigs ===== */
/* Stage, instruments and shared behaviour. Scene lengths are free units; the plinth top is y = 0. Every rig has
   start(P) back to rest, env(t) size of the vibration 0..1, wave(t) position of the vibrating part -1..1,
   step(dt, t) things that fly or fall, draw(t) pose, tone(e) what is heard. */
(function () {
  const LAB = window.LAB, K = LAB.kit, E = LAB.engine, T = THREE, F = LAB.fmt, { sin, cos, exp, sqrt, abs, PI, min, max, pow } = Math, TAU = 2 * PI, clamp = K.clamp;
  LAB.T0 = .55; const T0 = LAB.T0;
  LAB.stage = () => {
    const { scene, root } = E.stage(), s = { scene, root, hide: [], labels: [], own: [], t: 0, done: false }, d = K.part('dais', 'dais', { satin: K.once('top', () => E.polish(K.fresh('satin'))) }); d.children.forEach(m => { m.castShadow = false; }); scene.add(d); s.hide.push(d);
    s.contact = (set, x, z, ry = 0, par = root) => { const g = new T.Group(); g.add(K.contact(set)); g.position.set(x, 0, z); g.rotation.y = ry; par.add(g); s.hide.push(g); return g; };
    s.display = (x, z, ry) => { const m = K.screen(944, 556), g = new T.Group(); s.own.push(m); g.add(K.part('kit', 'display'), K.part('kit', 'screen', { screen: m })); g.position.set(x, 0, z); g.rotation.y = ry; root.add(g); s.contact('kit', x, z, ry); return m; };
    /* Round level columns, 24 light rings each */
    s.columns = (list, dx = .27) => {
      const n = 24, st = .0232, y0 = .044, M = new T.Matrix4(), c = new T.Color(), geo = new T.CylinderGeometry(.027, .027, .0165, 28); const cs = list.map(([, hex, , x, z]) => { const g = K.part('kit', 'column'); g.add(K.part('kit', 'tube')); g.position.set(x, 0, z); root.add(g); const b = new T.InstancedMesh(geo, new T.MeshBasicMaterial({ toneMapped: false }), n); for (let k = 0; k < n; k++) { M.setPosition(x, y0 + (k + .5) * st, z); b.setMatrixAt(k, M); b.setColorAt(k, c.set(0)); } b.frustumCulled = false; b.renderOrder = 3; root.add(b); return { b, x, z, col: new T.Color(hex) }; });
      return { set(v) { cs.forEach((o, i) => { for (let k = 0; k < n; k++) { const u = clamp(v[i] * n - k, 0, 1); o.b.setColorAt(k, c.setRGB(.62, .67, .71).lerp(o.col, u)); } o.b.instanceColor.needsUpdate = true; }); }, labels: list.map((l, i) => ({ cls: l[2], pr: 1, text: l[0], at: v => v.set(cs[i].x, .63, cs[i].z), lift: 6 })) };
    };
    /* Microphone at p, looking at q */
    s.mic = (p, q) => { const g = new T.Group(), h = K.part('kit', 'mic'), x = q[0] - p[0], z = q[2] - p[2], a = Math.atan2(z, -x); h.position.y = p[1]; const post = K.part('kit', 'micpost'), y = p[1] - .05; post.scale.y = y; post.position.set(.105, 0, 0); const f = K.part('kit', 'micfoot'); f.position.x = .105; g.add(h, post, f); g.position.set(p[0], 0, p[2]); g.rotation.y = a; root.add(g); return g; };
    return s;
  };
  const at = (o, p, r = [0, 0, 0]) => { o.position.set(...p); o.rotation.set(...r); return o; };
  /* Electric striker. `down`: which way the arm hangs. swing(a) turns the arm; a = 0 is contact. */
  const striker = (g, x, y, part = 'arm', post = true) => { const m = new T.Group(), a = K.part('tools', part); m.add(K.part('tools', 'motor'), a); m.position.set(x, y, 0); g.add(m); if (post) { const p = K.part('tools', 'post'), f = K.part('tools', 'foot'); p.position.set(0, -y, -.17); p.scale.y = y - .03; f.position.set(0, -y, -.17); m.add(p, f); } m.arm = a; return m; };
  /* Swing: wait, draw back, hit at t = T0, bounce away and stay clear. 1 = far away, 0 = contact */
  const hit = t => t < T0 - .30 ? 1 : t < T0 - .14 ? 1 + .25 * K.smooth((t - T0 + .30) / .16) : t < T0 ? 1.25 * (1 - pow((t - T0 + .14) / .14, 2)) : K.smooth(min(1, (t - T0) / .28));
  /* Envelopes. Struck: fades with tau. Driven: grows to full size, then stops soon after the drive ends. The touch (from tc on) absorbs the vibration quickly. */
  const base = r => Object.assign(r, { tc: Infinity, tp: Infinity, start(P) { r.P = P; r.tc = r.tp = Infinity; if (r.init) r.init(P); }, touch(t) { if (r.tp === Infinity) { r.tp = t; r.tc = t + .28; } },
    env(t) { if (t < T0 || r.mute && r.mute()) return 0; const cut = t > r.tc ? exp(-(t - r.tc) / .05) : 1; if (r.drive) { const e = 1 - exp(-(min(t, r.t1()) - T0) / .22); return e * (t > r.t1() ? exp(-(t - r.t1()) / .10) : 1) * cut; } return max(0, (exp(-(t - T0) / r.tau) - .012) / .988) * cut; },
    amp(t) { return r.env(t) * r.force(); }, force: () => [0, .45, .72, 1][r.P.q || 2], phase: t => TAU * r.f() / r.slow * (t - T0), wave: t => r.amp(t) * sin(r.phase(t)), end: () => { const e = r.drive ? r.t1() + .9 : T0 + r.tau * 4.4; return min(e, r.tc + 1.5); }, pad: t => r.tp === Infinity ? 1 : 1 - K.smooth((t - r.tp) / .28), step() {}, targets: () => [r.g] }, r.own || {});
  const R = LAB.rigs = {}, group = (s, x, z = 0, ry = 0) => { const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry; s.root.add(g); return g; };
  const phiF = u => { u = clamp(u, 0, 1); return u * u * (6 - 4 * u + u * u) / 3; }; // shape of a bending prong, fixed at its foot

  LAB.tool = { at, striker, hit, base, group }; // building blocks for the sound sources

  /* ---------- shared behaviour of the tabs ---------- */
  /* get() gives the rig that is in use. The clock runs in real time; only the picture of the fast vibration is slowed. */
  LAB.source = (s, get) => {
    s.reset = () => { s.t = 0; s.done = false; s.used = false; const r = get(); r.start(s.P); }; s.restart = s.reset;
    s.step = dt => { const r = get(); s.t += dt; if (s.auto && s.auto.touch && s.t >= T0 + s.auto.touch) r.touch(s.t); r.step(dt, s.t); if (s.t >= r.end()) { s.done = true; if (s.after) s.after(); } }; s.level = () => get().amp(s.t); s.rec = () => s.done || !get().recv ? 0 : get().recv(s.t); s.hear = () => get().tone(s.done ? 0 : get().amp(s.t), s.t); s.vib = () => get().amp(s.t) > .02; s.touchNow = () => { const r = get(); if (s.t > T0 && !s.done && s.vib()) { r.touch(s.t); s.used = true; return true; } return false; };
    s.clock = () => s.done ? 'finished' : s.t <= T0 ? 'ready' : 't = ' + F(s.t - T0) + ' s'; return s;
  };
  /* Trace on the display: position of the vibrating part against time */
  LAB.trace = (mon, s, r, o) => {
    const k = Math.floor(s.t * 14) + '|' + s.done + JSON.stringify(s.P) + (o.key || ''); mon.set(k, (g, W, H) => {
      const C = LAB.C, x = 56, y = 86, w = W - 112, h = 262, m = y + h / 2, span = o.span || 6, X = t => x + (t / span) * w; LAB.txt(g, o.title, x, 44, 34, C.T, 720, 'left'); g.fillStyle = '#0d2434'; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(147,173,186,.75)'; for (let q = x + 6; q < x + w - 6; q += 22) g.fillRect(q, m - 1.5, 12, 3); LAB.txt(g, o.rest || 'rest position', x + w - 12, m + 22, 24, C.M, 600, 'right');
      g.strokeStyle = C.P; g.lineWidth = 5; g.lineJoin = 'round'; g.beginPath(); const te = min(s.t, span), n = 620; for (let i = 0; i <= n; i++) { const t = te * i / n, q = m - clamp(t < T0 && !o.pre ? 0 : r.wave(t), -1.15, 1.15) * h * .43; i ? g.lineTo(X(t), q) : g.moveTo(X(t), q); } g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(X(te), m - clamp(s.t < T0 && !o.pre ? 0 : r.wave(te), -1.15, 1.15) * h * .43, 8, 0, 7); g.fill();
      const v = s.vib(), c = (q, a, b, col) => { LAB.txt(g, a, q, 398, 27, C.M, 650); LAB.txt(g, b, q, 462, 52, col, 800); }; c(W * .27, o.what, v ? 'VIBRATING' : 'STILL', v ? C.H : C.M); c(W * .74, 'SOUND', v ? 'YES' : 'NO', v ? C.K : C.M); if (o.foot) LAB.txt(g, o.foot, W / 2, 522, 25, C.E, 650); });
  };
  /* Two traces: the source above, the listener below */
  LAB.heard = v => v > .3 ? 'Yes' : v > .045 ? 'Faint' : 'No';
  LAB.duo = (mon, s, r, o) => {
    const k = Math.floor(s.t * 14) + '|' + s.done + JSON.stringify(s.P) + (o.key || ''); mon.set(k, (g, W, H) => {
      const C = LAB.C, x = 56, w = W - 112, h = 140, span = o.span || 6, te = min(s.t, span), strip = (y, name, f, c) => { LAB.txt(g, name, x, y - 24, 30, C.T, 720, 'left'); g.fillStyle = '#0d2434'; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(147,173,186,.6)'; for (let q = x + 6; q < x + w - 6; q += 22) g.fillRect(q, y + h / 2 - 1.5, 12, 3); g.strokeStyle = c; g.lineWidth = 5; g.lineJoin = 'round'; g.beginPath(); let px = 0, py = 0; for (let i = 0; i <= 560; i++) { const t = te * i / 560; px = x + t / span * w; py = y + h / 2 - clamp(t < T0 ? 0 : f(t), -1.1, 1.1) * h * .42; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(px, py, 7, 0, 7); g.fill(); };
      strip(54, o.a, r.wave, C.H); strip(250, o.b, r.wave2, C.K); const v = s.vib(), q = LAB.heard(s.rec()), c = (X, a, b, col) => { LAB.txt(g, a, X, 428, 26, C.M, 650); LAB.txt(g, b, X, 484, 48, col, 800); }; c(W * .27, 'SOURCE', v ? 'VIBRATING' : 'STILL', v ? C.H : C.M); c(W * .74, 'SOUND ARRIVES', q.toUpperCase(), q === 'No' ? C.M : C.K); if (o.foot) LAB.txt(g, o.foot, W / 2, 532, 25, C.E, 650); });
  };
})();
/* ===== models/rigs ===== */
/* Wave sources for frequency, amplitude and wavelength. Every rig has src(t), the position of the vibrating part, and at{}, the places of its labels. */
(function () {
  const LAB = window.LAB, K = LAB.kit, T = THREE, F = LAB.fmt, { at, base, group } = LAB.tool, T0 = LAB.T0, { sin, cos, exp, sqrt, abs, PI, min, max, floor, round } = Math, TAU = 2 * PI, clamp = K.clamp, R = LAB.rigs = {};
  const BLUE = new T.Color(0x2f86e0), DEEP = new T.Color(0x0a2f7a), PALE = new T.Color(0x9ccdf5), RED = new T.Color(0xdc143c);
  /* Many small balls that stand for the particles of a medium */
  const dots = (par, n, r, seg = 8) => { const m = new T.InstancedMesh(new T.SphereGeometry(r, seg, max(5, seg - 2)), new T.MeshStandardMaterial({ roughness: .4 }), n), M = new T.Matrix4(), c = new T.Color(); m.frustumCulled = false; for (let i = 0; i < n; i++) m.setColorAt(i, BLUE); par.add(m); return { m, put(i, x, y, z, k = 1) { M.makeScale(k, k, k); M.setPosition(x, y, z); m.setMatrixAt(i, M); }, tint(i, q) { m.setColorAt(i, q < 0 ? c.copy(BLUE).lerp(PALE, min(1, -q)) : c.copy(BLUE).lerp(DEEP, min(1, q))); }, done() { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }; };
  /* Loudspeaker of any size; it looks towards +x and its cone moves by u (in its own size) */
  const speaker = (s, par, x, y, k, stand = true) => { const g = new T.Group(), b = new T.Group(); b.rotation.z = -PI / 2; b.scale.setScalar(k); g.position.set(x, 0, 0); b.position.y = y; g.add(b); par.add(g); b.add(K.part('speakerfull', 'frame'), K.part('speakerfull', 'magnet')); const cone = K.part('speakerfull', 'cone'), uS = { value: 0 }; b.add(cone); const flex = n => { const m = K.patch(K.fresh(n), 'flex', { u: { uS }, vh: 'uniform float uS;', v: '{float r=length(position.xz);float w=r>.3?clamp((.428-r)/.056,0.,1.):clamp((.232-r)/.125,0.,1.);transformed.y+=uS*w*w*(3.-2.*w);}' }); m.side = T.DoubleSide; s.own.push(m); return m; }; b.add(K.part('speakerfull', 'surround', { rubber: flex('rubber'), spider: flex('spider') })); if (stand) { const p = K.part('tools', 'post'), f = K.part('tools', 'foot'), dx = -.32 * k; p.position.set(dx, 0, 0); p.scale.y = y - .255 * k + .01; f.position.set(dx, 0, 0); g.add(p, f); } g.move = u => { uS.value = cone.position.y = u; }; return g; };

  const GOLD = 0xc77700;
  /* Double arrow between two moving points; it marks one wavelength */
  const bracket = (s, par, z) => { const m = new T.MeshBasicMaterial({ color: GOLD, toneMapped: false }), g = new T.Group(); s.own.push(m); const bar = K.mesh(new T.CylinderGeometry(.0042, .0042, 1, 10).rotateZ(PI / 2), m, null, false), a = K.mesh(new T.ConeGeometry(.013, .036, 20).rotateZ(PI / 2), m, null, false), b = K.mesh(new T.ConeGeometry(.013, .036, 20).rotateZ(-PI / 2), m, null, false), p = [0, 1].map(() => K.mesh(new T.CylinderGeometry(.0026, .0026, 1, 8), m, null, false)); g.add(bar, a, b, ...p); g.position.z = z; par.add(g); return { g, set(x0, x1, y, y0, y1 = y + .02) { g.visible = x1 > x0 + .08; bar.position.set((x0 + x1) / 2, y, 0); bar.scale.x = max(.01, x1 - x0 - .06); a.position.set(x0 + .018, y, 0); b.position.set(x1 - .018, y, 0); p.forEach((o, i) => { o.position.set(i ? x1 : x0, (y0 + y1) / 2, 0); o.scale.y = y1 - y0; }); } }; };
  /* Glowing curve that can change its shape on every frame */
  const wire = (s, par, x0, x1, r, n = 220) => { const q = 10, P = new Float32Array((n + 1) * q * 3), N = new Float32Array(P.length), C = new Float32Array(P.length), I = [], g = new T.BufferGeometry(), c = new T.Color(); for (let i = 0; i < n; i++) for (let j = 0; j < q; j++) { const a = i * q + j, b = i * q + (j + 1) % q; I.push(a, b, a + q, b, b + q, a + q); } g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setIndex(I); const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .3, side: T.DoubleSide }), o = new T.Mesh(g, m); o.frustumCulled = false; o.castShadow = true; s.own.push(m); par.add(o);
    return { o, set(f, tint) { for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = f(x), d = (f(x + .002) - y) / .002, l = sqrt(1 + d * d), v = tint(x); v < 0 ? c.copy(BLUE).lerp(PALE, min(1, -v)) : c.copy(BLUE).lerp(DEEP, min(1, v)); for (let j = 0; j < q; j++) { const a = TAU * j / q, k = (i * q + j) * 3, u = cos(a), w = sin(a); N[k] = -d / l * u; N[k + 1] = u / l; N[k + 2] = w; P[k] = x + r * N[k]; P[k + 1] = y + r * N[k + 1]; P[k + 2] = r * w; C[k] = c.r; C[k + 1] = c.g; C[k + 2] = c.b; } } for (const a of ['position', 'normal', 'color']) g.attributes[a].needsUpdate = true; } }; };
  /* Printed plate */
  const plate = (s, par, w, h, px, pos, draw, two) => { const m = K.screen(px, round(px * h / w)); s.own.push(m); if (two) m.side = T.DoubleSide; const o = new T.Mesh(new T.PlaneGeometry(w, h), m); o.position.set(...pos); par.add(o); o.set = (k, f = draw) => m.set(k, (g, W, H) => { g.fillStyle = '#fbfcfd'; g.fillRect(0, 0, W, H); f(g, W, H); }); o.set(0); return o; };
  /* the two crowded places (phase 0) around the middle of a wave that has travelled u units */
  const pair = (u, lam, x0, x1) => { let k = Math.ceil((u - x1 + 1e-6) / lam), b = u - k * lam, a = b - lam; if (a < x0) return null; const m = (x0 + x1) / 2; while (a - lam >= x0 && abs((a + b) / 2 - lam - m) < abs((a + b) / 2 - m)) { a -= lam; b -= lam; } return b <= u + 1e-6 ? [a, b] : null; };

  /* ---------- 1 · wave on a long spring (1 unit = 1 m) ---------- */
  R.spring = (s, X) => {
    const g = group(s, X, .04); s.contact('spring', 0, 0, 0, g); g.add(K.part('spring', 'bench')); const dr = K.part('spring', 'driver'), rod = K.part('spring', 'drod'), es = K.part('spring', 'endstop', { felt: K.material('rubber') }); dr.position.x = -.915; es.position.x = .800; g.add(dr, rod, es); const Y = .592, A0 = -.755, L = 1.535, C = 1.2, NT = 64, RR = .080, NS = 96;
    const uD = { value: new Float32Array(NS + 1) }, bend = (m, tint) => K.patch(m, tint ? 'coilt' : 'coil', { u: { uD }, vh: `varying float vC;uniform float uD[${NS + 1}];`, v: `{float q=clamp((position.x-(${A0.toFixed(3)}))/${L.toFixed(3)},0.,.99999)*${NS}.;int i=int(q);transformed.x+=mix(uD[i],uD[i+1],fract(q));vC=(uD[i]-uD[i+1])*${(NS / L).toFixed(3)};}`, ...(tint ? { fh: 'varying float vC;', f: 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.015,.10,.60),smoothstep(.03,.34,vC)*.92);' } : {}) });
    class Helix extends T.Curve { constructor(a, b) { super(); this.a = a; this.b = b; } getPoint(t) { const u = this.a + (this.b - this.a) * t, w = TAU * u * NT; return new T.Vector3(A0 + L * u, RR * cos(w), RR * sin(w)); } }
    const coil = (a, b, r, mat, tint) => { const m = bend(mat, tint), o = new T.Mesh(new T.TubeGeometry(new Helix(a, b), round((b - a) * NT * 26), r, 8), m); o.position.y = Y; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.customDepthMaterial = bend(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking })); s.own.push(m, o.customDepthMaterial); g.add(o); return o; };
    const hm = new T.MeshBasicMaterial({ visible: false }), hb = new T.Mesh(new T.CylinderGeometry(RR, RR, L, 12).rotateZ(PI / 2), hm); hb.position.set(A0 + L / 2, Y, 0); s.own.push(hm); g.add(hb); /* easy to click */ const MU = 32 / NT; coil(0, 1, .0042, new T.MeshStandardMaterial({ color: 0xc3cad1, roughness: .20, metalness: .75 }), true); coil(MU - .5 / NT, MU + .5 / NT, .0068, new T.MeshStandardMaterial({ color: 0xdc143c, roughness: .35 })); const br = bracket(s, g, .11), XM = A0 + L * MU;
    plate(s, g, 1.72, .028, 3072, [0, .4520, .1812], (c, W, H) => { for (let i = 0; i <= 16; i += 2) LAB.txt(c, i * 10 + (i ? '' : ' cm'), W / 2 + (-.80 + i * .1) / 1.72 * W, H * .54, 44, '#182c46', 750); });
    const r = base({ g, slow: 1, f: () => +r.P.f, drive: true, at: { mark: [X + XM, Y + .10, .04], comp: [0, 0, 0], rare: [0, 0, 0], lam: [0, 0, 0], drv: [X - .915, .73, .04], end: [X + .82, .71, .04] }, own: {
      C, L, force: () => r.P.a, t1: () => T0 + 8, end: () => T0 + 9.6, lam: () => C / r.f(), src: t => .03 * r.env(t) * r.P.a * sin(r.phase(t)), xi: (u, t) => r.src(t - u * L / C) * (1 - K.smooth((u - .90) / .10)), dx: t => r.xi(MU, t),
      draw(t) { for (let i = 0; i <= NS; i++) uD.value[i] = r.xi(i / NS, t); rod.position.set(A0 + .0 + uD.value[0], Y, 0); const lam = r.lam(), on = t > T0 && t < r.t1(), q = on ? pair((t - T0) * C, lam, .04, L - .10) : null; br.g.visible = false; r.q = q; if (q) { br.set(A0 + q[0], A0 + q[1], .80, .70); const mz = X + A0; r.at.lam = [mz + (q[0] + q[1]) / 2, .805, .15]; r.at.comp = [mz + q[0], .455, .19]; r.at.rare = [mz + (q[0] + q[1]) / 2, .455, .19]; } },
      tone: () => ['knock', 0, 400] } }); return r;
  };

  /* ---------- 2 · sound in a tube and its curve ---------- */
  R.air = (s, X) => {
    const g = group(s, X), Y = .56, L = 1.5, SL = 200, U = 4.18 / L, C = 343 / U / SL, b = new T.Group(); b.position.y = Y; g.add(b); const e0 = K.part('tubes', 'ends'); b.add(e0, K.part('tubes', 'tube')); e0.position.y = 0; const sp = speaker(s, g, -L / 2 - .012, Y, .355, false), G0 = .42;
    const N = 1900, d = dots(b, N, .0072), rnd = K.rng(4), Q = Array.from({ length: N }, (_, i) => { let y, z; do { y = rnd() * 2 - 1; z = rnd() * 2 - 1; } while (y * y + z * z > 1); return [((i + rnd()) / N) * (L - .02) + .01, y * .160, z * .160]; });
    const w = wire(s, b, -L / 2 + .012, L / 2 - .012, .0105), lm = new T.MeshBasicMaterial({ color: 0x8593a3, toneMapped: false }), base0 = new T.Group(); s.own.push(lm); for (let i = 0; i < 38; i++) base0.add(K.mesh(new T.BoxGeometry(.022, .0028, .0028), lm, [-L / 2 + .03 + i * .0389, G0, 0], false)); b.add(base0); const br = bracket(s, b, .0), F0 = 220; const drops = [0, 1].map(() => { const m = K.mesh(new T.CylinderGeometry(.0024, .0024, 1, 8), new T.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: .75, toneMapped: false }), null, false); b.add(m); s.own.push(m.material); return m; });
    const r = base({ g, slow: SL, f: () => +r.P.f, drive: true, at: { src: [X - L / 2 - .05, Y + .17, 0], comp: [0, 0, 0], rare: [0, 0, 0], lam: [0, 0, 0], curve: [X + L / 2 + .01, Y + G0, 0], amp: [0, 0, 0] }, own: {
      t1: () => T0 + 9, end: () => T0 + 10.6, force: () => r.P.a, lam: () => 343 / r.f(), lu: () => 343 / r.f() / U, sig: (t, x) => { const u = t - x / C; return u < T0 ? 0 : r.env(u) * r.P.a * cos(TAU * r.f() / SL * (u - T0)); }, src: t => r.env(t) * r.P.a * sin(r.phase(t)),
      draw(t) { const A = .046 * F0 / r.f(); sp.move(A / .355 * .55 * r.src(t)); for (let i = 0; i < N; i++) { const q = Q[i]; d.put(i, clamp(q[0] + A * r.src(t - q[0] / C), .006, L - .004) - L / 2, q[1], q[2]); d.tint(i, r.sig(t, q[0]) * 1.1); } d.done(); w.set(x => G0 + .135 * r.sig(t, x + L / 2), x => r.sig(t, x + L / 2) * 1.1);
        const q = t > T0 + .5 && t < r.t1() ? pair((t - T0) * C, r.lu(), .06, L - .06) : null; r.q = q; br.g.visible = false; drops.forEach(o => { o.visible = !!q; }); if (q) { const a = q[0] - L / 2, e = q[1] - L / 2, top = G0 + .135 * r.P.a; br.set(a, e, G0 + .20, G0 + .14, G0 + .215); drops.forEach((o, i) => { o.position.set(i ? e : a, (top + .16) / 2, 0); o.scale.y = top - .16; }); r.at.lam = [X + (a + e) / 2, Y + G0 + .205, 0]; r.at.comp = [X + a, Y - .17, .1]; r.at.rare = [X + (a + e) / 2, Y - .17, .1]; } },
      tone: e => ['speaker', e, r.f()] } }); return r;
  };

  /* ---------- 3 · toothed wheels and a card ---------- */
  const WZ = { 40: .10, 60: .02, 80: -.06 };
  R.savart = (s, X) => {
    const g = group(s, X, .06), Y = .56; s.contact('savart', 0, 0, 0, g); g.add(K.part('savart', 'sbase')); const wh = K.part('savart', 'wheels'), po = K.part('savart', 'cpost'), h = new T.Group(); wh.position.y = Y; h.add(K.part('savart', 'holder')); g.add(wh, po, h); const uB = { value: 0 }, cm = K.patch(K.fresh('ivory'), 'card', { u: { uB }, vh: 'uniform float uB;', v: '{float q=clamp(-position.y/.112,0.,1.);transformed.x+=uB*q*q;transformed.y+=uB*uB*q*3.;}' }), card = K.part('savart', 'card', { ivory: cm }); s.own.push(cm); card.position.y = .10; h.add(card); const dot = {}; for (const n of [40, 60, 80]) { dot[n] = K.mesh(new T.CylinderGeometry(.0085, .0085, .004, 24).rotateX(PI / 2), K.material('red'), [0, n * .0204 / TAU - .0225, WZ[n] + .009]); wh.add(dot[n]); }
    const r = base({ g, slow: 40, f: () => r.P.n * r.P.w, drive: true, z: .02, y: 1, at: { card: [0, 0, 0], wheel: [0, 0, 0], motor: [X, Y + .10, -.30] }, own: {
      t1: () => T0 + 6, end: () => T0 + 7, force: () => .8, R: () => r.P.n * .0204 / TAU,
      draw(t) { const f = r.f(), ph = (t - T0) * f / 40, u = ((ph % 1) + 1) % 1, z = WZ[r.P.n], lift = t < T0 ? 1 - K.smooth((t - T0 + .35) / .35) : K.smooth((t - r.t1()) / .3), on = lift < .02; wh.rotation.z = -ph * TAU / r.P.n; r.y = Y + r.R() + .004 + .05 * lift; h.position.set(0, r.y, z); po.position.z = z; uB.value = on && t >= T0 ? (u < .5 ? .0204 * u : .0102 * exp(-(u - .5) * 9) * cos((u - .5) * 26)) : 0; for (const n in dot) dot[n].visible = +n === r.P.n; r.at.card = [X - .01, r.y + .14, .06 + z]; r.at.wheel = [X - r.R() * .78, Y - r.R() * .72, .06 + z]; r.turns = max(0, min(t, r.t1()) - T0) / 40 * r.P.w; },
      wave: t => { const u = ((r.f() / 40 * (t - T0)) % 1 + 1) % 1; return u < .5 ? -1 + 4 * u : 1 - 4 * (u - .5); }, tone: e => ['reed', e, r.f()] } }); return r;
  };

  /* ---------- 4 · loudspeaker with pointer and scale ---------- */
  R.swing = (s, X) => {
    const g = group(s, X), Y = .66, k = .58, sp = speaker(s, g, -.50, Y, k), MM = .042; const rod = new T.Group(), st = K.material('steel'); rod.add(K.mesh(new T.CylinderGeometry(.0055, .0055, .56, 16).rotateZ(PI / 2), K.material('white'), [.19, 0, 0]), K.mesh(new T.CylinderGeometry(.020, .024, .012, 32).rotateZ(PI / 2), K.material('white'), [-.09, 0, 0]), K.mesh(new T.CylinderGeometry(.030, .030, .006, 40).rotateZ(PI / 2), K.material('white'), [.47, 0, 0]), K.mesh(new T.BoxGeometry(.0045, .125, .0045), K.material('red'), [.25, .055, .0]), K.mesh(new T.SphereGeometry(.010, 20, 14), K.material('red'), [.25, 0, 0])); rod.position.set(-.50, Y, 0); g.add(rod);
    const PX = -.25, pl = plate(s, g, .23, .15, 900, [PX, Y + .165, -.012], () => {}, false), pk = K.mesh(new T.BoxGeometry(.252, .172, .010), K.material('white'), [PX, Y + .165, -.0185]), pp = K.part('tools', 'post'), pf = K.part('tools', 'foot'); pp.position.set(PX, 0, -.035); pp.scale.y = Y + .20; pf.position.set(PX, 0, -.035); g.add(pk, pp, pf);
    const ga = K.part('gauge', 'gauge'); ga.position.set(.42, Y - .012, 0); const gp = K.part('tools', 'post'), gf = K.part('tools', 'foot'); gp.position.set(.50, 0, 0); gp.scale.y = Y - .075; gf.position.set(.50, 0, 0); g.add(ga, gp, gf); const bm = new T.MeshBasicMaterial({ color: 0xff2a3c, transparent: true, opacity: .85, toneMapped: false }), beam = K.mesh(new T.CylinderGeometry(.0024, .0024, 1, 8).rotateZ(PI / 2), bm, null, false), hot = K.mesh(new T.CircleGeometry(.007, 24).rotateY(PI / 2), bm, null, false); s.own.push(bm); g.add(beam, hot);
    const r = base({ g, slow: 100, f: () => +r.P.f, drive: true, at: { src: [X - .62, Y + .28, 0], ptr: [X + PX, Y + .26, 0], ga: [X + .50, Y + .05, 0] }, own: {
      t1: () => T0 + 6, end: () => T0 + 7, force: () => r.P.a / 2, src: t => r.env(t) * r.P.a * sin(r.phase(t)),
      draw(t) { const u = r.src(t) * MM; sp.move(u / k); rod.position.x = -.50 + u; const xe = -.50 + .473 + u, x1 = .418; beam.position.set((xe + x1) / 2, Y, 0); beam.scale.x = x1 - xe; hot.position.set(xe + .001, Y, 0); pl.set('a' + r.P.a, (c, W, H) => { const q = MM / .23 * W, m = W / 2, X = v => m + v * q, a = r.P.a; c.fillStyle = 'rgba(199,119,0,.20)'; c.fillRect(X(-a), 0, 2 * a * q, H); c.fillStyle = '#182c46'; for (let i = -26; i <= 26; i++) { const l = i % 10 ? i % 5 ? 50 : 80 : 120; c.fillRect(X(i / 10) - (i % 5 ? 1.5 : 3), H - l, i % 5 ? 3 : 6, l); } for (let i = -2; i <= 2; i++) LAB.txt(c, String(abs(i)), X(i), H - 166, 74, '#182c46', 750); c.strokeStyle = '#a35f00'; c.fillStyle = '#a35f00'; c.lineWidth = 8; const y = 180; c.beginPath(); c.moveTo(X(0), y); c.lineTo(X(a) - 14, y); c.stroke(); c.beginPath(); c.moveTo(X(a), y); c.lineTo(X(a) - 34, y - 24); c.lineTo(X(a) - 34, y + 24); c.fill(); LAB.txt(c, 'amplitude ' + F(a, 1) + ' mm', m, 74, 84, '#8a5200', 800); }); },
      tone: e => ['speaker', e, r.f()] } }); return r;
  };

  /* ---------- 5 · two microphones on a measuring rail (1 m = 1.25 units) ---------- */
  R.rail = (s, X) => {
    const g = group(s, X), Y = .62, M = 1.25, SL = 700, C = 343 * M / SL; { const c = K.contact('rail'), h = new T.Group(); h.add(c); g.add(h); s.hide.push(h); } g.add(K.part('rail', 'rail')); const car = x => { const c = K.part('rail', 'carriage'); c.children.forEach(m => { if (m.name === 'red') m.visible = false; }); c.position.x = x; g.add(c); return c; };
    const XS = -.20, sp = speaker(s, g, XS, Y, .27, false); car(XS - .035); g.add(K.mesh(new T.CylinderGeometry(.010, .010, .14, 20), K.material('steel'), [XS - .035, .47, 0])); plate(s, g, 1.42, .019, 3072, [.690, .3115, .0512], (c, W, H) => { for (let i = 0; i <= 11; i++) LAB.txt(c, i * 10 + (i ? '' : ' cm'), (i * .125 + .02) / 1.42 * W, H * .54, 34, '#182c46', 750); });
    const mics = [-.062, .062].map((z, i) => { const m = new T.Group(), a = K.part('kit', 'mic'), p = K.part('kit', 'micpost'); a.position.set(0, Y, z); p.position.set(.105, .39, z * .6); p.scale.y = Y - .44; p.position.z = z; const c = car(0); g.remove(c); c.position.x = .105; m.add(a, p, c, K.mesh(new T.BoxGeometry(.05, .016, .15), K.material('white'), [.105, .403, 0])); const mt = new T.MeshBasicMaterial({ color: i ? 0x1f7ae6 : 0xe2264a, toneMapped: false }), l = K.mesh(new T.CylinderGeometry(.0018, .0018, Y - .335, 8), mt, [0, (Y + .335) / 2 - .018, z], false), k = K.mesh(new T.TorusGeometry(.036, .0045, 12, 40).rotateY(PI / 2), mt, [0, Y, z], false), dn = K.mesh(new T.BoxGeometry(.0032, .030, .0026), mt, [0, .325, .0535], false); s.own.push(mt); l.position.z = .0535; l.scale.y = .82; l.position.y = .47; m.add(l, k, dn); g.add(m); return m; });
    const N = 1500, d = dots(g, N, .0062), rnd = K.rng(21), Q = Array.from({ length: N }, () => { let y, z; do { y = rnd() * 2 - 1; z = rnd() * 2 - 1; } while (y * y + z * z > 1); return [-.17 + rnd() * 1.66, Y + y * .17, z * .17]; }), br = bracket(s, g, 0);
    const r = base({ g, slow: SL, f: () => +r.P.f, drive: true, at: { src: [X + XS, Y + .13, 0], a: [X, Y + .05, -.06], b: [0, 0, 0], d: [0, 0, 0] }, own: {
      t1: () => T0 + 14, end: () => T0 + 14.8, lam: () => 343 / r.f(), force: () => .7, near: () => { const n = r.P.d / 100 / r.lam(), k = round(n); return k > 0 && abs(n - k) * r.lam() < .0101 ? k : 0; }, sig: (t, x) => { const u = t - (x - XS) / C; return u < T0 ? 0 : r.env(u) * cos(TAU * r.f() / SL * (u - T0)); }, src: t => r.env(t) * sin(r.phase(t)),
      draw(t) { const lu = r.lam() * M, A = .40 * lu / TAU; sp.move(.05 * r.src(t)); const x2 = r.P.d / 100 * M; mics[1].position.x = x2; for (let i = 0; i < N; i++) { const q = Q[i], x = q[0] + A * r.src(t - (q[0] - XS) / C); if (x < XS + .03 || abs(q[1] - Y) < .05 && (abs(q[2] + .062) < .05 && x > -.05 && x < .19 || abs(q[2] - .062) < .05 && x > x2 - .05 && x < x2 + .19)) d.put(i, 0, 0, 0, 0); else d.put(i, x, q[1], q[2]); d.tint(i, r.sig(t, q[0]) * 1.1); } d.done(); br.set(0, x2, .90, .69, .915); r.at.b = [X + x2, Y + .05, .06]; r.at.d = [X + x2 / 2, .905, 0]; },
      tone: e => ['speaker', e, r.f()] } }); return r;
  };

  /* ---------- 6 · tone generator ---------- */
  R.gen = (s, X) => {
    const g = group(s, X); s.contact('gen', 0, 0, 0, g); g.add(K.part('gen', 'desk'), K.part('gen', 'gen')); const gm = K.screen(560, 312); s.own.push(gm); g.add(K.part('gen', 'gscreen', { screen: gm })); const kn = [.115, .235].map(x => { const k = K.part('gen', 'knob'); k.position.set(x, .58, .146); g.add(k); return k; }), h = new T.Group(); h.position.set(.80, 0, -.02); h.rotation.y = -1.0; g.add(h); const sp = speaker(s, h, 0, .56, .42);
    const lb = (x, y, t) => plate(s, g, .092, .018, 256, [x, y, .1452], (c, W, H) => { c.fillStyle = '#20262d'; c.fillRect(0, 0, W, H); LAB.txt(c, t, W / 2, H * .55, 34, '#e6f1f6', 700); }); lb(.115, .517, 'FREQUENCY'); lb(.235, .517, 'AMPLITUDE'); const ka = [0, 0];
    const r = base({ g, slow: 100, f: () => +r.P.f, drive: true, at: { gen: [X - .10, .80, 0], spk: [X + .80, .80, -.02], kf: [X + .115, .62, .15] }, own: {
      t1: () => T0 + 4, end: () => T0 + 4.9, force: () => r.P.a / 3, src: t => r.amp(t) * sin(r.phase(t)),
      draw(t) { sp.move(.075 * r.src(t)); kn[0].rotation.z = (225 - 54 * (r.f() / 100 - .0) - 90) * PI / 180; kn[1].rotation.z = (225 - 81 * r.P.a - 90) * PI / 180; const on = r.amp(t) > .02; gm.set([r.P.f, r.P.a, on].join(), (c, W, H) => { c.strokeStyle = '#16384c'; c.lineWidth = 2; for (let i = 1; i < 10; i++) { c.beginPath(); c.moveTo(W * i / 10, 0); c.lineTo(W * i / 10, H); c.stroke(); } for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(0, H * i / 6); c.lineTo(W, H * i / 6); c.stroke(); } c.strokeStyle = LAB.C.P; c.lineWidth = 6; c.beginPath(); for (let i = 0; i <= 300; i++) { const y = H * .56 - (on ? r.force() : 0) * H * .30 * sin(TAU * r.f() * .02 * i / 300); i ? c.lineTo(W * i / 300, y) : c.moveTo(0, y); } c.stroke(); LAB.txt(c, r.f() + ' Hz', 20, 34, 42, LAB.C.T, 750, 'left'); LAB.txt(c, on ? 'ON' : 'OFF', W - 20, 34, 38, on ? LAB.C.P : LAB.C.M, 750, 'right'); }); },
      tone: e => ['speaker', e, r.f()] } }); return r;
  };

  /* ---------- the big display: a captured trace that can be measured ---------- */
  /* o: title, unit (text under the time axis), win (length of the picture in seconds of real time), traces [{y(seconds) -1..1, c, w, dash}], T (period to mark), A (height to mark), foot [[name, value, colour] x 2], show 0..1 */
  LAB.scope = (mon, key, o) => mon.set(key, (g, W, H) => {
    const C = LAB.C, x = 56, w = W - 112, y = 92, h = 262, m = y + h / 2, XX = t => x + t / o.win * w, YY = v => m - v * h * .40; LAB.txt(g, o.title, x, 46, 33, C.T, 720, 'left'); if (o.right) LAB.txt(g, o.right, W - 56, 46, 29, C.E, 750, 'right'); g.fillStyle = '#0d2434'; g.fillRect(x, y, w, h); g.strokeStyle = 'rgba(147,173,186,.18)'; g.lineWidth = 2; for (let i = 1; i < 10; i++) { g.beginPath(); g.moveTo(x + w * i / 10, y); g.lineTo(x + w * i / 10, y + h); g.stroke(); } g.fillStyle = 'rgba(147,173,186,.75)'; for (let q = x + 6; q < x + w - 6; q += 22) g.fillRect(q, m - 1.5, 12, 3);
    for (const q of o.traces) { g.strokeStyle = q.c; g.lineWidth = q.w || 5; g.lineJoin = 'round'; g.setLineDash(q.dash || []); g.beginPath(); const e = (q.show === undefined ? o.show : q.show) * o.win; for (let i = 0; i <= 700; i++) { const t = e * i / 700, v = YY(q.y(t)); i ? g.lineTo(XX(t), v) : g.moveTo(XX(t), v); } g.stroke(); } g.setLineDash([]);
    const arrow = (x0, y0, x1, y1) => { const a = Math.atan2(y1 - y0, x1 - x0); g.strokeStyle = g.fillStyle = C.E; g.lineWidth = 4; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); for (const [p, q, b] of [[x0, y0, a + PI], [x1, y1, a]]) { g.beginPath(); g.moveTo(p, q); g.lineTo(p - 16 * cos(b - .42), q - 16 * sin(b - .42)); g.lineTo(p - 16 * cos(b + .42), q - 16 * sin(b + .42)); g.fill(); } };
    if (o.show >= 1 && o.T && !o.noT) { const a = o.T * .25, b = o.T * 1.25, yy = y + 17; if (b < o.win) { g.strokeStyle = 'rgba(255,194,74,.6)'; g.lineWidth = 2; for (const t of [a, b]) { g.beginPath(); g.moveTo(XX(t), yy - 10); g.lineTo(XX(t), m); g.stroke(); } arrow(XX(a), yy, XX(b), yy); } }
    if (o.show >= 1 && o.A) { const t = o.T * (floor(o.win / o.T - .30) + .25); arrow(XX(t), m, XX(t), YY(o.A)); }
    if (o.unit) LAB.txt(g, o.unit, x + w, y + h + 22, 23, C.M, 600, 'right'); if (o.left) LAB.txt(g, o.left, x, y + h + 22, 23, C.E, 700, 'left'); o.foot.forEach(([a, b, c], i) => { const q = W * (i ? .74 : .27); LAB.txt(g, a, q, 418, 27, C.M, 650); LAB.txt(g, b, q, 476, 50, c, 800); }); if (o.note) LAB.txt(g, o.note, W / 2, 530, 25, C.E, 650);
  });
})();
/* ===== tabs ===== */
(function () {
  const LAB = window.LAB, F = LAB.fmt, vec = f => v => v.set(...f()), RED = 0xe2264a, BLUE = 0x1f7ae6, T0 = LAB.T0, C = LAB.C, TAU = 2 * Math.PI, { sin, cos, min, max, floor } = Math;
  const cols = (s, x1, x2) => s.columns([['Frequency', BLUE, 'cyan', x1, .08], ['Amplitude', RED, 'amber', x2, 0]]), manual = () => LAB.app.mode === 'manual', hum = s => s.vib() && !s.done, prog = (s, sec) => LAB.kit.clamp((s.t - T0) / sec, 0, 1), key = (s, p, ...x) => [floor(p * 60), s.done, hum(s), JSON.stringify(s.P), ...x].join('|');
  const live = (s, back = 2) => () => { if (LAB.app.playing && !s.done) { s.t = min(s.t, T0 + back); return ''; } return 'play'; }, ms = t => F(t * 1000, t < .00999 ? 2 : 1) + ' ms';
  const FREQ = 'Frequency', opt = (v, label) => ({ v, label });

  /* ---------- 1 ---------- */
  const S1 = [2, 3, 4];
  LAB.tabs.push({
    nav: 'Wave on a spring', title: 'Crowded, spread, crowded, spread', startLabel: 'Start pushing', again: 'Push again', table: true, tableTitle: 'Your measurements', hold: 1.2,
    explain: 'A motor pushes and pulls one end of a long spring. Crowded parts and spread-out parts run along it, just as they run through air when sound passes. This wave is slow enough to see and measure.',
    params: [{ key: 'f', type: 'choice', label: 'Pushes in one second', def: 2, physical: true, options: S1.map(v => opt(v, v + ' Hz')) }, { key: 'a', type: 'choice', label: 'Size of each push', def: 1, physical: true, options: [opt(.5, 'Small: 1.5 cm'), opt(1, 'Large: 3 cm')] }],
    reads: [{ k: 'f', label: 'Frequency', c: 'cyan' }, { k: 'a', label: 'Amplitude', c: 'amber' }, { k: 'l', label: 'Wavelength', c: 'net' }, { k: 'm', label: 'Red turn is' }],
    steps: ['Start the motor. Follow one crowded part with your eyes.', 'Press Pause. Read the length of the gold arrow on the scale below the spring.', 'Choose 4 Hz. What happens to the arrow?', 'Now choose a smaller push. Does the arrow change?', 'Watch the red turn. Does it travel along?'],
    remember: ['A crowded part is a compression (C). A spread-out part is a rarefaction (R).', 'Wavelength is the distance from one compression to the next. Its symbol is λ and its unit is the metre.', 'Each turn only swings about its own place.'],
    auto: [{ set: { f: 2, a: 1 }, say: '2 pushes a second: the wavelength is 0.60 m.' }, { set: { f: 4, a: 1 }, say: '4 pushes a second: the compressions are closer together.' }, { set: { f: 4, a: .5 }, say: 'Smaller pushes: same wavelength, but each turn moves less.' }],
    note: 'Shown at real speed. The blue colour is added to mark the crowded turns. This wave is far too slow to hear, so this tab is silent. Simplified: the felt at the end takes in the whole wave.',
    build() {
      const s = LAB.stage(), r = LAB.rigs.spring(s, -.34), mon = s.display(1.10, -.80, -.36), c = cols(s, 1.00, 1.26), got = {};
      Object.assign(s, { cam: { target: [.02, .64, 0], dir: [.05, .20, 1], w: 3.15, h: 1.70, wNarrow: 3.0, tNarrow: [-.02, .70, 0] }, clear() { for (const k in got) delete got[k]; }, manual() { s.clear(); s.reset(); }, targets: () => [r.g],
        sync() { r.draw(s.t); const v = hum(s), p = prog(s, 1.5); if (manual() && r.q) got[s.P.f] = 1; c.set(v ? [s.P.f / 4.4, s.P.a * .9] : [0, 0]); LAB.scope(mon, key(s, p), { title: 'Red turn: position against time', unit: '1.5 s', win: 1.5, show: p, T: 1 / s.P.f, A: s.P.a * .95, left: p >= 1 ? 'arrow = time for one full swing' : '', traces: [{ y: t => .95 * s.P.a * sin(TAU * s.P.f * t), c: C.H }], foot: [['FREQUENCY', s.P.f + ' Hz', C.K], ['AMPLITUDE', F(3 * s.P.a, s.P.a < 1 ? 1 : 0) + ' cm', C.H]] }); },
        read: () => ({ r: { f: s.P.f + ' Hz', a: F(3 * s.P.a, s.P.a < 1 ? 1 : 0) + ' cm', l: hum(s) || s.done ? F(r.lam(), 2) + ' m' : '–', m: !hum(s) ? 'at rest' : r.dx(s.t) > .002 ? 'to the right' : r.dx(s.t) < -.002 ? 'to the left' : 'in the middle' }, table: { head: [{ t: 'Frequency', c: 'cyan' }, { t: 'Wavelength', c: 'net' }], rows: S1.map(f => [f + ' Hz', got[f] ? F(1.2 / f, 2) + ' m' : '–']) },
          verdict: s.t <= T0 ? ['equation', 'The spring is at rest', 'Predict: if you push more often, will the crowded parts be closer or farther apart?'] : s.done ? ['equation rest', 'More pushes a second → shorter wavelength', 'The size of the push does not change the wavelength.'] : !r.q ? ['equation', 'The wave is on its way', 'The first compression runs along the spring.'] : ['equation', `Compression to compression: λ = ${F(r.lam(), 2)} m`, 'The gold arrow marks one wavelength and moves with the wave.'] }),
        labels: [{ cls: 'gold', pr: 9, text: () => r.q ? 'One wavelength' : '', at: vec(() => r.at.lam), lift: 10 }, { cls: 'cyan', pr: 8, text: () => r.q ? 'Compression' : '', at: vec(() => r.at.comp), lift: -30 }, { cls: 'teal', pr: 7, text: () => r.q ? 'Rarefaction' : '', at: vec(() => r.at.rare), lift: -30 }, { cls: 'amber', pr: 6, text: () => r.q ? '' : 'Marked turn', at: vec(() => r.at.mark), lift: 14 }, { pr: 5, text: 'Motor', at: vec(() => r.at.drv), lift: 14 }, { pr: 4, text: 'Felt stop', at: vec(() => r.at.end), lift: 14 }, ...c.labels] });
      return LAB.source(s, () => r);
    }
  });

  /* ---------- 2 ---------- */
  LAB.tabs.push({
    nav: 'Draw the sound', title: 'Turn a sound into a curve', startLabel: 'Play the tone', again: 'Play again', table: true, tableTitle: 'Reading the curve', hold: 1.2,
    explain: 'The tube is full of air. The curve above it shows how crowded the air is at every place. Where the particles are crowded, the curve has a crest. Where they are spread out, it has a trough.',
    params: [{ key: 'f', type: 'choice', label: 'Frequency', def: 220, physical: true, options: [opt(220, 'Low: 220 Hz'), opt(440, 'High: 440 Hz')] }, { key: 'a', type: 'choice', label: 'Loudness', def: 1, physical: true, options: [opt(.5, 'Soft'), opt(1, 'Loud')] }],
    reads: [{ k: 'f', label: 'Frequency', c: 'cyan' }, { k: 'a', label: 'Height of a crest', c: 'amber' }, { k: 'l', label: 'Wavelength', c: 'net' }, { k: 't', label: 'One vibration takes' }],
    steps: ['Play the low tone. Find a crest and look straight down into the tube.', 'Press Pause. Which particles lie under a trough?', 'Play it softly. What changes in the curve and what stays?', 'Play the high tone. What changes now?', 'Compare the curve with the display: one shows distance, the other shows time.'],
    remember: ['Crest = compression. Trough = rarefaction.', 'The amplitude is the greatest height measured from the middle line.', 'Sound does not look like a snake in the air. The curve is only a graph of it.'],
    auto: [{ set: { f: 220, a: 1 }, say: 'Crests stand above the crowded places.' }, { set: { f: 220, a: .5 }, say: 'Softer: lower crests, same wavelength.' }, { set: { f: 440, a: 1 }, say: 'Higher tone: the crests are closer together.' }],
    note: 'Shown 200 × slower than real. The tube stands for 4.2 m of air. Particles far bigger, fewer and swinging much wider than real, and their random motion is left out.',
    build() {
      const s = LAB.stage(), r = LAB.rigs.air(s, -.34), mon = s.display(1.02, -.78, -.34), c = cols(s, .92, 1.18), got = {};
      Object.assign(s, { cam: { target: [-.02, .68, 0], dir: [.03, .16, 1], w: 2.90, h: 1.72, wNarrow: 2.9, tNarrow: [0, .74, 0] }, clear() { for (const k in got) delete got[k]; }, manual() { s.clear(); s.reset(); }, targets: () => [r.g],
        sync() { r.draw(s.t); const v = hum(s), p = prog(s, 2); if (manual() && r.q) got[s.P.f + '|' + s.P.a] = 1; c.set(v ? [s.P.f / 500, s.P.a] : [0, 0]); LAB.scope(mon, key(s, p), { title: 'At one place: crowding against time', unit: '0.010 s', win: .01, show: p, T: 1 / s.P.f, left: p >= 1 ? 'arrow = time for one vibration' : '', traces: [{ y: t => s.P.a * sin(TAU * s.P.f * t), c: C.K }], foot: [['FREQUENCY', s.P.f + ' Hz', C.K], ['ONE VIBRATION', ms(1 / s.P.f), C.E]] }); },
        read: () => ({ r: { f: s.P.f + ' Hz', a: s.P.a > .7 ? 'High' : 'Half as high', l: F(r.lam(), 2) + ' m', t: ms(1 / s.P.f) }, table: { head: ['Tone', { t: 'Crests', c: 'amber' }, { t: 'Wavelength', c: 'net' }], rows: [[220, 1], [220, .5], [440, 1], [440, .5]].map(([f, a]) => [(f === 220 ? 'Low' : 'High') + ', ' + (a === 1 ? 'loud' : 'soft'), got[f + '|' + a] ? a === 1 ? 'High' : 'Half' : '–', got[f + '|' + a] ? F(343 / f, 2) + ' m' : '–']) },
          verdict: s.t <= T0 ? ['equation', 'No sound: a flat line', 'Predict: what will the curve look like above a crowded place?'] : s.done ? ['equation rest', 'The curve has two sizes', 'Its height shows the amplitude. The distance between crests shows the wavelength.'] : !r.q ? ['equation', 'The sound enters the tube', 'The curve rises where the air is crowded.'] : ['equation', `Crest to crest: λ = ${F(r.lam(), 2)} m`, 'Follow the gold lines down: each one ends in a compression.'] }),
        labels: [{ cls: 'gold', pr: 9, text: () => r.q ? 'One wavelength' : '', at: vec(() => r.at.lam), lift: 8 }, { cls: 'cyan', pr: 8, text: () => r.q ? 'Compression' : '', at: vec(() => r.at.comp), lift: -26 }, { cls: 'teal', pr: 7, text: () => r.q ? 'Rarefaction' : '', at: vec(() => r.at.rare), lift: -26 }, { pr: 6, text: 'Loudspeaker', at: vec(() => r.at.src), lift: 14 }, ...c.labels] });
      return LAB.source(s, () => r);
    }
  });

  /* ---------- 3 ---------- */
  const pitch = f => f < 170 ? 'Low' : f < 350 ? 'Medium' : 'High';
  LAB.tabs.push({
    nav: 'Frequency', title: 'Frequency sets the pitch', startLabel: 'Lower the card', again: 'Lower it again', table: true, tableTitle: 'Your last five sounds', hold: 1.2,
    explain: 'A card touches a turning toothed wheel. Every tooth pushes the card aside and lets it snap back: one vibration for each tooth. Count the teeth that pass in one second and you know the frequency.',
    params: [{ key: 'n', type: 'choice', label: 'Wheel', def: 60, options: [40, 60, 80].map(v => opt(v, v + ' teeth')) }, { key: 'w', type: 'range', label: 'Speed of the wheel', min: 2, max: 8, step: 1, fmt: v => v + ' turns per second', def: 4 }],
    reads: [{ k: 'f', label: 'Frequency', c: 'cyan' }, { k: 't', label: 'One vibration takes', c: 'net' }, { k: 'p', label: 'Pitch', c: 'teal' }, { k: 'a', label: 'Amplitude', c: 'amber' }],
    steps: ['Lower the card and listen.', 'Move the slider. What happens to the sound when the wheel turns faster?', 'Keep the speed and change to the wheel with 80 teeth.', 'Find two different ways to make 240 Hz.', 'Hum along: is your voice higher or lower?'],
    remember: ['Frequency is the number of vibrations in one second. Its unit is the hertz (Hz).', 'The time for one vibration is the time period T. T = 1 ÷ frequency.', 'Higher frequency means higher pitch.'],
    auto: [{ set: { n: 60, w: 4 }, say: '60 teeth × 4 turns = 240 vibrations a second: 240 Hz.' }, { set: { n: 60, w: 8 }, say: 'Twice the speed: 480 Hz, a higher pitch.' }, { set: { n: 40, w: 2 }, say: 'Fewer teeth and a slow wheel: 80 Hz, a low pitch.' }],
    note: 'Movement shown 40 × slower than real, and the bending of the card is enlarged. You hear the true frequency.',
    build() {
      const s = LAB.stage(), r = LAB.rigs.savart(s, -.42), mon = s.display(.98, -.70, -.32), c = cols(s, .80, 1.06), log = [], f = () => r.f();
      Object.assign(s, { cam: { target: [.10, .64, 0], dir: [.16, .20, 1], w: 2.55, h: 1.66, wNarrow: 2.75, tNarrow: [.16, .68, 0] }, clear() { log.length = 0; }, manual() { s.clear(); s.reset(); }, targets: () => [r.g], onParam: live(s),
        sync() { r.draw(s.t); const v = hum(s), p = prog(s, 1.2); if (manual() && v && s.t > T0 + .8) { const k = s.P.n + '|' + s.P.w; if (log[0] !== k) { const i = log.indexOf(k); if (i > 0) log.splice(i, 1); log.unshift(k); log.length = min(5, log.length); } } c.set(v ? [f() / 660, .6] : [0, 0]); LAB.scope(mon, key(s, p), { title: 'Card: position against time', unit: '0.020 s', win: .02, show: p, T: 1 / f(), left: p >= 1 ? 'arrow = time period T' : '', traces: [{ y: t => { const u = (f() * t + .25) % 1; return .8 * (u < .5 ? -1 + 4 * u : 3 - 4 * u); }, c: C.P }], foot: [['FREQUENCY', f() + ' Hz', C.K], ['TIME PERIOD', ms(1 / f()), C.E]] }); },
        read: () => ({ r: { f: f() + ' Hz', t: ms(1 / f()), p: s.t > T0 && !s.done ? pitch(f()) : 'Silent', a: 'Stays the same' }, table: { head: ['Teeth × turns', { t: 'Frequency', c: 'cyan' }, { t: 'Pitch', c: 'teal' }], rows: [0, 1, 2, 3, 4].map(i => { if (!log[i]) return ['–', '–', '–']; const [a, b] = log[i].split('|'); return [a + ' × ' + b, a * b + ' Hz', pitch(a * b)]; }) },
          verdict: s.t <= T0 || s.done ? [s.done ? 'equation rest' : 'equation', s.done ? 'More vibrations a second → higher pitch' : 'The wheel turns, the card waits', s.done ? 'Change the wheel or the speed and listen again.' : 'Predict: which wheel gives the highest sound at the same speed?'] : ['equation', `${s.P.n} teeth × ${s.P.w} turns per second = ${f()} Hz`, `The card vibrates ${f()} times in one second.`] }),
        labels: [{ cls: 'teal', pr: 9, text: () => hum(s) ? 'Card vibrates' : 'Card', at: vec(() => r.at.card), lift: 18 }, { cls: 'gold', pr: 8, text: () => s.P.n + ' teeth', at: vec(() => r.at.wheel), lift: -20 }, ...c.labels] });
      return LAB.source(s, () => r);
    }
  });

  /* ---------- 4 ---------- */
  const LOUD = { .5: 'Soft', 1: 'Medium', 1.5: 'Loud', 2: 'Very loud' }, A4 = [.5, 1, 1.5, 2];
  LAB.tabs.push({
    nav: 'Amplitude', title: 'Amplitude sets the loudness', startLabel: 'Play the tone', again: 'Play again', table: true, tableTitle: 'Your measurements', hold: 1.2,
    explain: 'A light pointer is fixed to the cone of a loudspeaker. The scale shows how far the cone swings from its rest position. That greatest distance is the amplitude.',
    params: [{ key: 'a', type: 'range', label: 'Amplitude', min: .5, max: 2, step: .5, fmt: v => F(v, 1) + ' mm', def: 1 }, { key: 'f', type: 'choice', label: 'Frequency', def: 220, options: [opt(110, '110 Hz'), opt(220, '220 Hz')] }],
    reads: [{ k: 'a', label: 'Amplitude', c: 'amber' }, { k: 'l', label: 'Loudness', c: 'amber' }, { k: 'f', label: 'Frequency', c: 'cyan' }, { k: 'x', label: 'Pointer now', c: 'net' }],
    steps: ['Play the tone. Read the farthest point the red pointer reaches.', 'Move the slider to 2.0 mm. What do you hear?', 'Look at the display: did the time for one vibration change?', 'Keep the amplitude and change the frequency. What do you hear now?', 'Careful: amplitude is measured from the middle, not from end to end.'],
    remember: ['Amplitude is the greatest distance from the rest position.', 'Larger amplitude means a louder sound.', 'Changing the amplitude does not change the pitch.'],
    auto: [{ set: { a: .5, f: 220 }, say: 'Small amplitude: a soft sound.' }, { set: { a: 2, f: 220 }, say: 'Large amplitude: loud, but the same pitch.' }, { set: { a: 2, f: 110 }, say: 'Same amplitude, lower frequency: a lower pitch.' }],
    note: 'Shown 100 × slower than real. The movement and its scale are enlarged about 20 times. How loud a sound seems also depends on its frequency and on how far away you are.',
    build() {
      const s = LAB.stage(), r = LAB.rigs.swing(s, -.26), mon = s.display(1.00, -.72, -.32), c = cols(s, .88, 1.14), got = {}, now = () => hum(s) ? r.src(s.t) : 0;
      Object.assign(s, { cam: { target: [.06, .64, 0], dir: [.20, .16, 1], w: 2.70, h: 1.66, wNarrow: 2.95, tNarrow: [.08, .68, 0] }, clear() { for (const k in got) delete got[k]; }, manual() { s.clear(); s.reset(); }, targets: () => [r.g], onParam: live(s),
        sync() { r.draw(s.t); const v = hum(s), p = prog(s, 1.6); if (manual() && v && s.t > T0 + .8) got[s.P.a] = s.P.f; c.set(v ? [s.P.f / 300, s.P.a / 2.05] : [0, 0]); LAB.scope(mon, key(s, p), { title: 'Cone: position against time', unit: '0.020 s', win: .02, show: p, T: 1 / s.P.f, noT: true, A: s.P.a / 2, left: p >= 1 ? 'arrow = amplitude' : '', traces: [{ y: t => s.P.a / 2 * sin(TAU * s.P.f * t), c: C.H }], foot: [['AMPLITUDE', F(s.P.a, 1) + ' mm', C.H], ['FREQUENCY', s.P.f + ' Hz', C.K]] }); },
        read: () => ({ r: { a: F(s.P.a, 1) + ' mm', l: hum(s) ? LOUD[s.P.a] : 'Silent', f: s.P.f + ' Hz', x: F(Math.abs(now()), 1) + ' mm ' + (now() > .05 ? 'right' : now() < -.05 ? 'left' : '') }, table: { head: [{ t: 'Amplitude', c: 'amber' }, 'Loudness', { t: 'Frequency', c: 'cyan' }], rows: A4.map(a => [F(a, 1) + ' mm', got[a] ? LOUD[a] : '–', got[a] ? got[a] + ' Hz' : '–']) },
          verdict: s.t <= T0 ? ['equation', 'The cone is at rest', 'Predict: what will you hear if the cone swings twice as far?'] : s.done ? ['equation rest', 'Larger amplitude → louder', 'The pitch depends on the frequency only.'] : ['equation', `Amplitude ${F(s.P.a, 1)} mm: ${LOUD[s.P.a].toLowerCase()}`, `The pointer swings ${F(s.P.a, 1)} mm to each side, ${s.P.f} times a second.`] }),
        labels: [{ cls: 'amber', pr: 8, text: 'Loudspeaker', at: vec(() => r.at.src), lift: 12 }, { cls: 'gold', pr: 9, text: 'Pointer and scale', at: vec(() => r.at.ptr), lift: 14 }, { cls: 'teal', pr: 6, text: 'Laser gauge', at: vec(() => r.at.ga), lift: 14 }, ...c.labels] });
      return LAB.source(s, () => r);
    }
  });

  /* ---------- 5 ---------- */
  const F5 = [343, 500, 686, 1000];
  LAB.tabs.push({
    nav: 'Wavelength', title: 'Measure a wavelength with two microphones', startLabel: 'Play the tone', again: 'Play again', table: true, tableTitle: 'Your measurements', hold: 1,
    explain: 'Microphone A stays at 0 cm. Slide microphone B away from it. When both curves on the display rise and fall together again, B is exactly one wavelength from A.',
    params: [{ key: 'd', type: 'range', label: 'Microphone B at', min: 0, max: 110, step: 1, fmt: v => v + ' cm', def: 20 }, { key: 'f', type: 'choice', label: 'Frequency', def: 686, options: F5.map(v => opt(v, v + ' Hz')) }, { key: 'go', type: 'pad', label: 'When the curves match', options: [opt('note', 'Write down the wavelength')] }],
    reads: [{ k: 'f', label: 'Frequency', c: 'cyan' }, { k: 'd', label: 'Distance A to B', c: 'net' }, { k: 's', label: 'The two curves are', c: 'teal' }, { k: 'l', label: 'Wavelength found' }],
    steps: ['Play the tone and put B at 0 cm. The curves match.', 'Slide B slowly to the right. The blue curve slips behind the red one.', 'Stop where they match for the first time. Press “Write down the wavelength”.', 'Repeat with all four frequencies.', 'What do you notice when the frequency gets higher?'],
    remember: ['Two places one wavelength apart vibrate in step.', 'In the same air, a higher frequency has a shorter wavelength.', 'Sounds we hear have wavelengths from about 17 mm to 17 m.'],
    auto: [{ set: { f: 686, d: 25 }, say: 'B is half a wavelength away: the curves are opposite.' }, { set: { f: 686, d: 50 }, say: 'B at 50 cm: in step again. The wavelength is 0.50 m.' }, { set: { f: 343, d: 100 }, say: 'Lower tone: B must go to 100 cm. The wavelength is 1.00 m.' }],
    note: 'Shown 700 × slower than real. Particles bigger, fewer and swinging wider than real. Simplified: flat waves that keep their strength, no echoes, air at about 20 °C (343 m/s).',
    build() {
      const s = LAB.stage(), r = LAB.rigs.rail(s, -.86), mon = s.display(1.14, -.82, -.38), got = {}; let msg = ''; const near = () => r.near(), step = () => cos(TAU * s.P.d / 100 / r.lam()), stat = () => near() || s.P.d < 1.01 ? 'in step' : step() < -.93 ? 'opposite' : 'out of step', lag = () => s.P.d / 34300;
      Object.assign(s, { cam: { target: [.04, .66, 0], dir: [.06, .20, 1], w: 3.0, h: 1.66, wNarrow: 2.95, tNarrow: [.02, .70, 0] }, clear() { for (const k in got) delete got[k]; msg = ''; }, manual() { s.clear(); s.reset(); }, targets: () => [r.g],
        onParam() { msg = ''; if (LAB.app.playing && !s.done) { const T = 700 / s.P.f; if (s.t > T0 + 9) s.t -= floor((s.t - T0 - 6) / T) * T; return ''; } return 'play'; },
        action() { const k = near(); if (k === 1) { got[s.P.f] = s.P.d; msg = 'ok'; } else msg = k > 1 ? 'far' : 'no'; if (!LAB.app.playing) { if (s.done) s.reset(); LAB.app.playing = true; } },
        sync() { r.draw(s.t); const v = hum(s), p = prog(s, 1.8), w = TAU * s.P.f, ok = near() || s.P.d < 1.01; LAB.scope(mon, key(s, p), { title: 'Two microphones', right: 'A red · B blue', unit: '0.006 s', win: .006, show: p, noT: true, T: 1 / s.P.f, traces: [{ y: t => .92 * sin(w * t), c: C.H, w: 9 }, { y: t => .92 * sin(w * (t - lag())), c: C.K, w: 5 }], foot: [['DISTANCE A TO B', s.P.d + ' cm', C.E], ['THE CURVES ARE', stat().toUpperCase(), ok ? '#7fe0a0' : C.M]] }); },
        read: () => ({ r: { f: s.P.f + ' Hz', d: s.P.d + ' cm', s: s.t > T0 ? stat() : 'not there yet', l: got[s.P.f] ? F(got[s.P.f] / 100, 2) + ' m' : 'Not yet' }, table: { head: [{ t: 'Frequency', c: 'cyan' }, { t: 'Wavelength measured', c: 'net' }], rows: F5.map(f => [f + ' Hz', got[f] ? F(got[f] / 100, 2) + ' m' : '–']) },
          verdict: msg === 'ok' ? ['equation rest', `Measured: λ = ${F(got[s.P.f] / 100, 2)} m`, 'Correct. Now try another frequency.'] : msg === 'far' ? ['equation', 'You have gone too far', `The curves match, but B is ${near()} wavelengths away. Look for the first match.`] : msg === 'no' ? ['equation', 'Not in step yet', 'Slide B until the blue curve lies on the red one again.'] : s.t <= T0 ? ['equation', 'The loudspeaker is silent', 'Predict: does a higher tone have a longer or a shorter wavelength?'] : near() === 1 ? ['equation rest', 'In step: one wavelength', `Compressions reach A and B at the same moment. The distance is ${s.P.d} cm.`] : near() > 1 ? ['equation', `In step: ${near()} wavelengths`, 'There is an earlier place where the curves match.'] : s.P.d < 1.01 ? ['equation', 'Both at the same place', 'Now slide B to the right.'] : stat() === 'opposite' ? ['equation', 'Opposite: a compression at A, a rarefaction at B', 'B is half a wavelength further along, or one and a half, and so on.'] : ['equation', 'Out of step', 'Slide B until the blue curve lies on the red one.'] }),
        labels: [{ cls: 'amber', pr: 8, text: 'A', at: vec(() => r.at.a), lift: 18 }, { cls: 'cyan', pr: 9, text: 'B', at: vec(() => r.at.b), lift: 18 }, { cls: 'gold', pr: 9, text: () => s.P.d < 9 ? '' : near() === 1 ? 'One wavelength: ' + s.P.d + ' cm' : s.P.d + ' cm', at: vec(() => r.at.d), lift: 12 }, { pr: 5, text: 'Loudspeaker', at: vec(() => r.at.src), lift: 12 }] });
      return LAB.source(s, () => r);
    }
  });

  /* ---------- 6 ---------- */
  const done = new Set(), SIZE = ['', 'small', 'medium', 'large'], KEYS = [1, 2, 3, 4, 5], MIS = {
    1: { n: 'Match', q: 'Set the generator so that your curve lies exactly on the gold one.', t: { f: 300, a: 1 }, ok: p => p.f === 300 && p.a === 1, why: '6 waves in 0.020 s is 300 waves in one second, with a small amplitude.', no: 'Count the gold waves in 0.020 s. How high are they?' },
    2: { n: 'Louder', q: 'The gold curve is the first sound: 200 Hz. Make a louder sound with the same pitch.', t: { f: 200, a: 2 }, ok: p => p.f === 200 && p.a === 3, why: 'Louder needs a larger amplitude. Same pitch needs the same frequency.', no: 'Which size makes a sound louder? Which one must stay the same?' },
    3: { n: 'Higher', q: 'Start again from the gold curve. Make a sound with a higher pitch and the same amplitude.', t: { f: 200, a: 2 }, ok: p => p.f > 200 && p.a === 2, why: 'A higher frequency gives a higher pitch. The height of the curve stays the same.', no: 'Higher pitch means more waves in the same time.' },
    4: { n: 'Longest', q: 'Make the sound with the longest wavelength and make it as soft as possible.', ok: p => p.f === 100 && p.a === 1, why: 'In the same air the lowest frequency has the longest wavelength. A small amplitude is soft.', no: 'Think of tab 5: which tones had the longest wavelength?' },
    5: { n: 'Period', q: 'One vibration must take 0.0025 s, and the sound must be as loud as possible.', ok: p => p.f === 400 && p.a === 3, why: '1 ÷ 0.0025 s = 400 vibrations in one second: 400 Hz.', no: 'How many times does 0.0025 s fit into one second?' }
  };
  LAB.tabs.push({
    nav: 'Challenge', title: 'Tune the wave', startLabel: 'Play my wave', again: 'Play it again', pips: 5, hold: 1.4, explain: 'Use the tone generator. Set the frequency and the amplitude so that your sound fits the task, then check it.',
    params: [{ key: 'k', type: 'choice', label: 'Task', def: 1, physical: true, options: KEYS.map(v => opt(v, v + ' ' + MIS[v].n)) }, { key: 'f', type: 'choice', label: 'Frequency', def: 200, options: [100, 200, 300, 400, 500].map(v => opt(v, v + ' Hz')) }, { key: 'a', type: 'choice', label: 'Amplitude', def: 2, options: [opt(1, 'Small'), opt(2, 'Medium'), opt(3, 'Large')] }, { key: 'go', type: 'pad', label: 'Finish', options: [opt('check', 'Check my wave'), opt('next', 'Next task')] }],
    reads: [{ k: 'f', label: 'Your frequency', c: 'cyan' }, { k: 'a', label: 'Your amplitude', c: 'amber' }, { k: 't', label: 'One vibration takes', c: 'net' }, { k: 'l', label: 'Wavelength in air' }],
    steps: ['Read the task in the box below.', 'Choose frequency and amplitude. You hear and see your wave at once.', 'Press “Check my wave”.', 'Can you solve all five?'],
    remember: ['Frequency → pitch.', 'Amplitude → loudness.', 'Wavelength → distance from one compression to the next.'],
    auto: KEYS.map(k => ({ set: { k, f: 200, a: 2, ans: -1 }, say: ['', 'Can you match the gold curve?', 'How do you make it louder at the same pitch?', 'How do you make it higher but not louder?', 'Which tone has the longest wavelength?', 'Which frequency has a period of 0.0025 s?'][k] })),
    note: 'The loudspeaker moves 100 × slower than real, and its movement is enlarged. You hear the true frequency.',
    build() {
      const s = LAB.stage(), r = LAB.rigs.gen(s, -.62), mon = s.display(1.00, -.62, -.32), c = cols(s, .78, 1.04), M = () => MIS[s.P.k], good = () => M().ok(s.P);
      Object.assign(s, { cam: { target: [.06, .64, 0], dir: [.04, .20, 1], w: 2.85, h: 1.66, wNarrow: 2.8, tNarrow: [.03, .68, 0] }, passed: () => done, manual() { Object.assign(s.P, { ans: -1, f: 200, a: 2 }); s.reset(); }, targets: () => [r.g],
        onParam(k) { s.P.ans = -1; if (k === 'k') { s.P.f = 200; s.P.a = 2; return ''; } return live(s, 1)(); },
        action(k, a) { if (a === 'next') { Object.assign(s.P, { k: s.P.k % 5 + 1, f: 200, a: 2, ans: -1 }); s.reset(); return 'stop'; } s.P.ans = 1; if (good()) done.add(s.P.k); s.reset(); LAB.app.playing = true; },
        sync() { r.draw(s.t); const v = hum(s), p = prog(s, .9), m = M(), tr = []; if (m.t) tr.push({ y: t => m.t.a / 3 * sin(TAU * m.t.f * t), c: C.E, w: 9, show: 1 }); tr.push({ y: t => s.P.a / 3 * sin(TAU * s.P.f * t), c: C.P }); c.set(v ? [s.P.f / 520, s.P.a / 3] : [0, 0]); LAB.scope(mon, key(s, p), { title: m.t ? s.P.k === 1 ? 'Gold: the target' : 'Gold: the first sound' : 'Your wave', right: m.t ? 'Green: your wave' : '', unit: '0.020 s', win: .02, show: p, noT: true, T: 1 / s.P.f, traces: tr, foot: [['FREQUENCY', s.P.f + ' Hz', C.K], ['AMPLITUDE', SIZE[s.P.a].toUpperCase(), C.H]], note: s.P.ans === 1 ? good() ? 'CORRECT' : 'NOT YET' : '' }); },
        read() { const m = M(); return { r: { f: s.P.f + ' Hz', a: SIZE[s.P.a], t: ms(1 / s.P.f), l: F(343 / s.P.f, 2) + ' m' }, verdict: s.P.ans !== 1 ? ['equation', `Task ${s.P.k}: ${m.n}`, m.q] : good() ? ['equation rest', 'Correct', m.why] : ['equation', 'Not yet', m.no] }; },
        labels: [{ cls: 'teal', pr: 8, text: 'Tone generator', at: vec(() => r.at.gen), lift: 14 }, { pr: 6, text: 'Loudspeaker', at: vec(() => r.at.spk), lift: 12 }, ...c.labels] });
      return LAB.source(s, () => r);
    }
  });
})();
/* ===== app ===== */
/* Interface, Auto/Manual control and the main loop. */
(function () {
  const E = LAB.engine, K = LAB.kit, $ = id => document.getElementById(id), el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.textContent = h; return e; };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const PAGES = ['spring', 'curve', 'wheel', 'swing', 'rail', 'challenge'];
  const A = LAB.app = { i: -1, tab: null, sim: null, mode: 'auto', playing: false, sc: 0, hold: 0, cache: [] };
  let ui = {}, lastUi = 0, visible = true;

  /* ---------- panel ---------- */
  const CLS = { amber: 'ground', cyan: 'moving', net: 'netf', teal: 'pote' };
  function card(p, title, cls) { const s = el('section', 'card' + (cls ? ' ' + cls : '')); s.append(el('h2', '', title)); p.append(s); return s; }
  function buildPanel() {
    const t = A.tab, sec = $(PAGES[A.i]), p = sec.querySelector('.panel');
    document.querySelectorAll('.lab').forEach(s => { s.hidden = s !== sec; }); sec.prepend($('stage')); // the one 3D view moves to the open page
    document.querySelectorAll('.panel').forEach(x => { x.textContent = ''; x.removeAttribute('id'); }); p.id = 'panel'; ui = { p: {}, v: {}, row: {} };
    const btn = (id, label, cls, fn) => { const b = el('button', 'btn' + (cls ? ' ' + cls : ''), label); b.type = 'button'; if (id) b.id = id; b.addEventListener('click', fn); return b; };
    const c = card(p, t.title, 'ctl'); c.append(el('p', '', t.explain));
    const ac = el('div', 'action'); ac.append(btn('play', 'Start', 'primary', A.play), btn('reset', 'Reset', '', A.reset), btn('mAuto', 'Auto', '', () => setMode('auto')), btn('mManual', 'Manual', '', () => setMode('manual')), btn('snd', 'Sound on', '', () => { LAB.sound.toggle(); syncUI(); })); c.append(ac);
    for (const q of t.params) {
      const r = el('div', 'control row'), id = 'p-' + q.key; ui.row[q.key] = r;
      if (q.type === 'range' || q.type === 'time') {
        const h = el('div', 'control-head'), l = el('label', '', q.label), o = el('output'), n = el('input'); l.htmlFor = id; o.htmlFor = id; h.append(l, o);
        Object.assign(n, { type: 'range', id, min: q.min, max: q.max, step: q.step }); n.addEventListener('input', () => user(q, +n.value)); r.append(h, n); ui.p[q.key] = { n, o };
      } else if (q.type === 'choice' || q.type === 'pad') {
        const h = el('div', 'control-head'), l = el('span', '', q.label), s = el('div', 'seg'); l.id = id; h.append(l); s.setAttribute('role', 'group'); s.setAttribute('aria-labelledby', id);
        const bs = q.options.map(o => { const b = btn('', o.label, '', () => user(q, o.v)); b._v = o.v; s.append(b); return b; }); r.append(h, s); ui.p[q.key] = q.type === 'pad' ? {} : { bs };
      } else { const b = btn('', q.label, 'act', () => user(q)); r.append(b); ui.p[q.key] = { b }; }
      c.append(r);
    }
    const m = card(p, 'Live readings'); ui.vs = el('div', 'equation'); ui.vt = el('p', 'verdict-text'); m.append(ui.vs, ui.vt);
    if (t.pips) { ui.pips = el('div', 'pips'); ui.pips.setAttribute('role', 'img'); for (let i = 0; i < t.pips; i++) ui.pips.append(el('span')); m.append(ui.pips); }
    const d = el('div', 'readings'); for (const q of t.reads) { const x = el('div', 'reading'), b = el('b', CLS[q.c] || ''); x.append(el('span', '', q.label), b); d.append(x); ui.v[q.k] = b; } m.append(d);
    if (t.table) { ui.tw = el('div', 'table-wrap'); card(p, t.tableTitle || 'Record').append(ui.tw); }
    const ol = el('ol'); t.steps.forEach(x => ol.append(el('li', '', x))); card(p, 'What to do').append(ol);
    const ul = el('ul'); t.remember.forEach(x => ul.append(el('li', '', x))); card(p, 'Remember', 'insight wide').append(ul);
  }
  const set = (e, s) => { if (e._s !== s) { e.textContent = s; e._s = s; } };
  function syncUI() {
    const s = A.sim, t = A.tab; if (!s) return;
    for (const q of t.params) {
      if (q.show) { const h = !q.show(s); if (ui.row[q.key].hidden !== h) ui.row[q.key].hidden = h; } // controls that this mission does not use
      const u = ui.p[q.key], v = q.type === 'time' ? s.t : s.P[q.key];
      if (u.n) { if (q.type === 'time' && s.tmax && +u.n.max !== s.tmax) u.n.max = s.tmax; if (document.activeElement !== u.n || +u.n.value !== v) u.n.value = v; const w = u.n.value + '|' + v; if (u._w !== w) { u._w = w; u.n.style.setProperty('--f', (v - q.min) / (u.n.max - q.min) * 100 + '%'); const x = q.fmt ? q.fmt(v) : LAB.fmt(v, q.dec === undefined ? 1 : q.dec) + ' ' + q.unit; set(u.o, x); u.n.setAttribute('aria-valuetext', x); } }
      if (u.bs) u.bs.forEach(b => { const p = String(b._v === v); if (b.getAttribute('aria-pressed') !== p) b.setAttribute('aria-pressed', p); });
    }
    const r = s.read(); for (const k in r.r) set(ui.v[k], r.r[k]);
    const c = r.verdict[0].startsWith('equation') ? r.verdict[0] : 'equation ' + r.verdict[0]; if (ui.vs.className !== c) ui.vs.className = c; set(ui.vs, r.verdict[1]); set(ui.vt, r.verdict[2]);
    if (r.table) { const key = JSON.stringify(r.table); if (ui.tk !== key) { ui.tk = key; const tb = el('table'), h = el('thead'), hr = el('tr'); r.table.head.forEach(x => { const e = el('th', CLS[x.c] || '', x.t === undefined ? x : x.t); e.scope = 'col'; hr.append(e); }); h.append(hr); const b = el('tbody'); r.table.rows.forEach(w => { const tr = el('tr'); w.forEach((x, i) => { const e = el(i ? 'td' : 'th', '', x); if (!i) e.scope = 'row'; tr.append(e); }); b.append(tr); }); tb.append(h, b); ui.tw.replaceChildren(tb); } }
    if (ui.pips) { const g = s.passed(); [...ui.pips.children].forEach((e, i) => { e.className = g.has(i + 1) ? 'ok' : ''; }); ui.pips.setAttribute('aria-label', g.size + ' of ' + t.pips + ' missions completed'); }
    set($('stateText'), (A.mode === 'auto' ? 'Auto' : 'Manual') + ', ' + (A.playing && !(s.live && s.done) ? 'running' : s.live && (s.done || A.mode === 'manual') ? 'live' : s.done ? 'finished' : s.t > 0 ? 'paused' : 'ready') + (['ready', 'finished'].includes(s.clock()) ? '' : ' · ' + s.clock()));
    set($('play'), A.playing ? 'Pause' : s.done && A.mode === 'manual' ? t.again : s.t > 0 ? 'Resume' : A.mode === 'manual' && lbl(t.startLabel) || 'Start');
    $('mAuto').setAttribute('aria-pressed', A.mode === 'auto'); $('mManual').setAttribute('aria-pressed', A.mode === 'manual');
    set($('snd'), LAB.sound.on ? 'Sound: on' : 'Sound: off'); $('snd').setAttribute('aria-pressed', LAB.sound.on);
    set($('caption'), A.mode === 'auto' ? t.auto[A.sc].say : '');
  }
  const lbl = q => typeof q === 'function' ? q(A.sim) : q;
  const refresh = () => { A.sim.sync(); E.dirty = true; syncUI(); };

  /* ---------- modes ---------- */
  /* Cross-fade between demos: a picture of the last frame fades out over the new one, so the view never goes dark. */
  const veilOff = () => { const v = $('veil'); v.style.transition = 'none'; v.style.opacity = 0; };
  function veil(fn) {
    if (reduced.matches) { fn(); return; } const v = $('veil'), g = $('gl'); let c = v.firstChild; if (!c) { c = el('canvas'); v.append(c); }
    E.render(); c.width = g.width; c.height = g.height; c.getContext('2d').drawImage(g, 0, 0); v.style.transition = 'none'; v.style.opacity = 1; void v.offsetWidth; fn(); E.render(); v.style.transition = ''; v.style.opacity = 0;
  }
  function scenario(i) { const s = A.sim; A.sc = i % A.tab.auto.length; A.hold = 0; s.auto = A.tab.auto[A.sc]; Object.assign(s.P, s.auto.set); s.reset(); s.snap && s.snap(); refresh(); }
  function setMode(m) { if (A.mode === m) return; A.mode = m; A.hold = 0; if (m === 'auto') { A.playing = true; scenario(0); } else { A.playing = false; A.sim.auto = null; A.sim.manual && A.sim.manual(); } refresh(); }
  const take = () => { const s = A.sim; if (A.mode === 'auto') { A.mode = 'manual'; A.playing = false; s.auto = null; s.manual && s.manual(); } };
  function user(q, v) { // any use of a control hands over to Manual mode
    const s = A.sim; if (v === 'touch') { // touch: the running vibration goes on until the pad arrives
      if (s.touchNow()) { A.mode = 'manual'; s.auto = null; A.playing = true; } else $('live').textContent = 'Start the sound first.'; refresh(); return; }
    if (q.key === 'v' && A.mode === 'auto') { A.mode = 'manual'; s.auto = null; } else take();
    if (q.type === 'pad') { if (s.action(q.key, v) === 'stop') A.playing = false; } else { s.P[q.key] = v; if (q.physical) { A.playing = false; s.reset(); } if (s.onParam && s.onParam(q.key) === 'play') { s.reset(); A.playing = true; } }
    refresh();
  }
  A.answer = (k, v) => user(A.tab.params.find(q => q.key === k), v);
  A.play = () => { const s = A.sim; if (A.playing) A.playing = false; else { if (s.done) { if (A.mode === 'auto') scenario(A.sc + 1); else s.reset(); } A.playing = true; } refresh(); };
  /* A click on the model starts it from the beginning. */
  A.strike = () => { const s = A.sim; take(); s.reset(); s.t = .2; A.playing = true; refresh(); };
  A.reset = () => { A.hold = 0; A.playing = false; if (A.mode === 'auto') scenario(0); else { A.sim.reset(); A.sim.clear && A.sim.clear(); } refresh(); };

  /* ---------- tabs ---------- */
  A.select = i => {
    if (i === A.i) return;
    $('msg').hidden = true; A.i = i; A.tab = LAB.tabs[i];
    [...$('tabs').children].forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1; });
    let c = A.cache.find(x => x.i === i);
    if (!c) { LAB.sound.hush(); const P = {}; A.tab.params.forEach(q => { if (q.def !== undefined) P[q.key] = q.def; }); const sim = A.tab.build(P), tp = sim.tap; sim.P = P; sim.tap = (hit, dist) => { if (tp && tp(hit, dist)) return; if (hit) A.strike(); }; c = { i, sim }; }
    A.cache = A.cache.filter(x => x.i !== i); A.cache.push(c); while (A.cache.length > 3) E.disposeSim(A.cache.shift().sim); // keep at most three scenes in memory
    A.sim = c.sim; LAB.sound.hush(); A.mode = 'auto'; A.playing = !reduced.matches; buildPanel();
    set($('note'), A.tab.note || ''); veilOff(); E.setSim(A.sim); scenario(0); E.render(); $('live').textContent = A.tab.title; const tb = $('tab-' + i), nv = $('tabs'); nv.scrollLeft = tb.offsetLeft - (nv.clientWidth - tb.offsetWidth) / 2;
  };

  /* ---------- loop ---------- */
  A.tick = dt => {
    const s = A.sim; if (!s) return;
    if (A.playing) {
      if (!s.done) { s.step(dt * (s.rate ? s.rate() : 1)); s.sync(); E.dirty = true; }
      if (s.done) { if (A.mode === 'manual') { A.playing = false; syncUI(); } else { A.hold += dt; if (A.hold > (A.tab.hold || 2.4)) (A.tab.noVeil ? f => f() : veil)(() => { if (A.mode === 'auto' && A.playing) scenario(A.sc + 1); }); } }
    }
    if (A.playing && !s.done) LAB.sound.play(...s.hear()); else LAB.sound.hush(); // you hear exactly the vibration that you see
    E.cameraTick(dt);
  };
  let last = 0;
  function frame(ts) {
    requestAnimationFrame(frame); const ms = ts - last; last = ts; if (A.hands) return; // hands: automated tests drive the clock
    if (document.hidden || !visible || !A.sim) { LAB.sound.hush(); return; }
    A.tick(Math.min(.08, ms / 1000));
    if (E.dirty) { E.render(); if (ms < 400) E.tune(ms); }
    if (ts - lastUi > 100 && A.playing) { lastUi = ts; syncUI(); }
  }
  A.syncUI = syncUI;

  /* ---------- start ---------- */
  async function start() {
    [...$('tabs').children].forEach((b, i) => b.addEventListener('click', () => A.select(i)));
    $('tabs').addEventListener('keydown', e => { const n = LAB.tabs.length, d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; let i = d ? (A.i + d + n) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1; if (i < 0) return; e.preventDefault(); A.select(i); $('tabs').children[i].focus(); });
    try { E.init($('gl'), $('stage'), $('labels')); } catch (err) { console.warn(err); const m = $('msg'); m.hidden = false; m.textContent = 'This lab needs WebGL to draw in 3D. Turn on hardware acceleration in your browser settings, or open the lab in a recent version of Chrome, Edge, Firefox or Safari.'; return; }
    if (!['dais', 'kit', 'tools', 'tubes', 'speakerfull', 'spring', 'savart', 'rail', 'gen', 'gauge'].every(k => window.LAB_ASSETS && LAB_ASSETS[k])) { const m = $('msg'); m.hidden = false; m.textContent = 'The laboratory could not be loaded. Keep the assets folder next to index.html.'; return; }
    $('zin').onclick = () => E.zoom(.8); $('zout').onclick = () => E.zoom(1.25); $('home').onclick = () => E.home();
    $('gl').addEventListener('keydown', e => { const f = { ArrowLeft: () => E.orbit(-.12, 0), ArrowRight: () => E.orbit(.12, 0), ArrowUp: () => E.orbit(0, -.08), ArrowDown: () => E.orbit(0, .08), '+': () => E.zoom(.8), '=': () => E.zoom(.8), '-': () => E.zoom(1.25), '0': () => E.home(), ' ': A.play }[e.key]; if (f) { e.preventDefault(); f(); } });
    new IntersectionObserver(x => { visible = x[x.length - 1].isIntersecting; E.dirty = true; }).observe($('stage'));
    document.addEventListener('visibilitychange', () => { E.dirty = true; if (document.hidden) LAB.sound.hush(); });
    A.select(0); A.ready = true; requestAnimationFrame(frame);
  }
  start();
})();
