/* Sound Is Produced by Vibrating Objects. Needs three.js r128 (three.min.js). Includes the three.js r128 OrbitControls add-on (MIT). */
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
    fork: () => { const a = osc('sine', 256, out), b = osc('sine', 1605, out); return { play(e, f) { set(a.g.gain, e * .8); set(b.g.gain, e * e * e * .10); }, off() { set(a.g.gain, 0); set(b.g.gain, 0); } }; },
    drum: () => { const m = [[1, .9], [1.59, .4], [2.14, .22], [2.65, .12]].map(([k, a]) => ({ k, a, v: osc('sine', 110 * k, out) })), bp = filt('bandpass', 900, .7, out), n = C.createGain(); n.gain.value = 0; noise().connect(n); n.connect(bp); return { play(e, f) { m.forEach((q, i) => { set(q.v.o.frequency, f * q.k * (1 + .12 * e * e)); set(q.v.g.gain, Math.pow(e, 1 + i * .8) * q.a, .006); }); set(n.gain, Math.pow(e, 7) * .5, .004); }, off() { m.forEach(q => set(q.v.g.gain, 0)); set(n.gain, 0); } }; },
    string: () => { const m = Array.from({ length: 10 }, (_, i) => osc('sine', 82 * (i + 1), out)); return { play(e, f, b) { m.forEach((q, i) => { q.o.frequency.value = f * (i + 1); set(q.g.gain, b ? Math.min(.6, Math.abs(b[i]) * (i + 1) * 9) : 0, .008); }); }, off() { m.forEach(q => set(q.g.gain, 0)); } }; },
    air: () => { const a = osc('sine', 160, out), a2 = osc('sine', 320, out), bp = filt('bandpass', 160, 5, out), n = C.createGain(); n.gain.value = 0; noise().connect(n); n.connect(bp); return { play(e, f) { set(a.o.frequency, f, .03); set(a2.o.frequency, f * 2, .03); set(bp.frequency, f * 1.02, .03); set(a.g.gain, e * .65); set(a2.g.gain, e * e * .08); set(n.gain, e * .5); }, off() { [a.g, a2.g, n].forEach(g => set(g.gain, 0)); } }; },
    glass: () => { const m = [[1, .5], [2.32, .25], [4.25, .12]].map(([k, a]) => ({ k, a, v: osc('sine', 900 * k, out) })); return { play(e, f) { m.forEach((q, i) => { set(q.v.o.frequency, f * q.k); set(q.v.g.gain, Math.pow(e, 1 + i) * q.a, .005); }); }, off() { m.forEach(q => set(q.v.g.gain, 0)); } }; },
    voice: () => { const g = C.createGain(); g.gain.value = 0; const s = C.createOscillator(); s.type = 'sawtooth'; s.frequency.value = 120; s.connect(g); s.start(); [[730, 8, 1], [1090, 10, .55], [2440, 12, .25]].forEach(([f, q, a]) => { const k = C.createGain(); k.gain.value = a * 1.5; k.connect(out); g.connect(filt('bandpass', f, q, k)); }); const l = filt('lowpass', 260, .7, out); g.connect(l); return { play(e, f) { set(s.frequency, f * (1 + .006 * Math.sin(C.currentTime * 32)), .02); set(g.gain, e * .5); }, off() { set(g.gain, 0); } }; },
    breath: () => { const n = C.createGain(); n.gain.value = 0; noise().connect(n); n.connect(filt('lowpass', 700, .5, out)); return { play(e) { set(n.gain, e * .05, .05); }, off() { set(n.gain, 0); } }; },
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
/* The sound sources. Scene lengths are free units; the plinth top is y = 0. Every rig has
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

  /* ---------- 1 · tuning fork ---------- */
  R.fork = (s, X) => {
    const g = group(s, X), uA = { value: 0 }, uC = { value: 0 }, L = .56, Y0 = .60, bend = (k, m) => K.patch(m, 'fork', { u: { uA: k, uC }, vh: 'uniform float uA,uC;', v: `{float q=clamp((position.y-${Y0})/${L},0.,1.);q=q*q*(6.-4.*q+q*q)/3.;float sd=sign(position.x);transformed.x+=sd*uA*q;float c=sd*.058;transformed.x=mix(transformed.x,c+(position.x-c)*max(.08,1.-uC*q/.017),step(.0001,uC)*step(.6,position.y));}` });
    const F1 = new T.Group(), mF = bend(uA, K.fresh('chrome')), pr = K.part('fork', 'prongs', { chrome: mF }); F1.add(pr, K.part('fork', 'stem')); g.add(F1); s.own.push(mF);
    /* at real speed the eye sees a blur: faint copies of the prongs over their whole swing */
    const blur = new T.Group(); F1.add(blur); const gh = [-1, -.8, -.45, .45, .8, 1].map(k => { const u = { value: 0 }, m = K.patch(new T.MeshStandardMaterial({ color: 0x8d99a5, roughness: .3, metalness: .4, transparent: true, opacity: .20, depthWrite: false }), 'forkg', { u: { uA: u }, vh: 'uniform float uA;', v: `{float q=clamp((position.y-${Y0})/${L},0.,1.);q=q*q*(6.-4.*q+q*q)/3.;transformed.x+=sign(position.x)*uA*q;}` }); s.own.push(m); const p = K.part('fork', 'prongs', { chrome: m }); p.children.forEach(o => { o.castShadow = false; o.renderOrder = 3; }); blur.add(p); return { k, u }; });
    const A = new T.Group(), B = new T.Group(); g.add(A, B); A.add(K.part('fork', 'boxw'), K.part('fork', 'gantry')); s.contact('fork', 0, 0, 0, A);
    /* table-tennis ball on a thread */
    const RB = .046, PX = -.12, PY = 1.50, LT = .42, bp = new T.Vector3(), ball = K.mesh(new T.SphereGeometry(RB, 40, 28), new T.MeshPhysicalMaterial({ color: 0xff7a1a, roughness: .38, clearcoat: .3 })), th = K.mesh(new T.CylinderGeometry(.0022, .0022, 1, 8).translate(0, -.5, 0), new T.MeshStandardMaterial({ color: 0x59646e, roughness: .8 })); A.add(ball, th); th.position.set(PX, PY, 0); th.scale.y = LT - RB * .9;
    const k1 = striker(A, .1275, .72), pad = K.part('tools', 'pad'), sl = K.part('tools', 'slider'), po = K.part('tools', 'post'), fo = K.part('tools', 'foot'); at(sl, [0, 1.0, -.34], [PI / 2, 0, 0]); po.scale.y = .95; po.position.set(0, .02, -.34); fo.position.set(0, 0, -.34); g.add(pad); A.add(sl, po, fo);
    /* second set-up: fork upside down over a bowl of water */
    B.add(K.part('fork', 'clamp'), K.part('fork', 'bowl')); const WY = .186, RW = .310, wm = K.patch(new T.MeshStandardMaterial({ color: 0x6fc3e6, roughness: .04, transparent: true, opacity: .55, depthWrite: false }), 'rip', { u: { uR: { value: 0 }, uP: { value: 0 } }, vh: 'uniform float uR,uP;float rp(vec2 p,float x){float d=length(p-vec2(x,0.));return sin(d*95.-uP)*exp(-d*7.)*smoothstep(.0,.03,d);}', vn: `{float e=.004;vec2 p=position.xz;float a=rp(p,-.058)+rp(p,.058);float hx=rp(p+vec2(e,0.),-.058)+rp(p+vec2(e,0.),.058)-a,hz=rp(p+vec2(0.,e),-.058)+rp(p+vec2(0.,e),.058)-a;objectNormal=normalize(vec3(-hx*uR/e,1.,-hz*uR/e));}`, v: 'transformed.y+=(rp(position.xz,-.058)+rp(position.xz,.058))*uR;', end: 'gl_FragColor.a=mix(.50,.86,pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),2.));' }), wu = wm.userData.px[0][1].u; s.own.push(wm);
    const disc = (() => { const nr = 60, na = 96, P = [], I = []; for (let i = 0; i <= nr; i++) for (let j = 0; j < na; j++) { const r = RW * pow(i / nr, .8), a = TAU * j / na; P.push(r * cos(a), 0, r * sin(a)); } for (let i = 0; i < nr; i++) for (let j = 0; j < na; j++) { const a = i * na + j, b = i * na + (j + 1) % na; I.push(a, b, a + na, b, b + na, a + na); } const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(P, 3)); q.setIndex(I); q.computeVertexNormals(); return q; })(), wat = new T.Mesh(disc, wm); wat.position.y = WY; wat.renderOrder = 4; B.add(wat); const wb = new T.Mesh(new T.LatheGeometry([[0, .021], [.13, .024], [.19, .043], [.245, .082], [.284, .13], [.3045, WY - .001]].map(q => new T.Vector2(q[0], q[1])), 80), K.material('water')); wb.renderOrder = 3; B.add(wb);
    const rod = (x0, z0, x1, z1, y) => { const m = K.mesh(new T.CylinderGeometry(.009, .009, Math.hypot(x1 - x0, z1 - z0), 18).rotateX(PI / 2), K.material('steel')); m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.rotation.y = Math.atan2(x1 - x0, z1 - z0); B.add(m); }; const k2 = striker(B, .1275, .74, 'arm', false); rod(.1275, -.19, .1275, -.46, .74); rod(-.02, -.46, .16, -.46, .74);
    const ND = 90, dr = new T.InstancedMesh(new T.SphereGeometry(.0085, 12, 9), new T.MeshStandardMaterial({ color: 0x3fb2e6, roughness: .08 }), ND), D = Array.from({ length: ND }, () => ({ on: 0, p: [0, 0, 0], v: [0, 0, 0] })), M = new T.Matrix4(), rnd = K.rng(5); dr.castShadow = true; dr.frustumCulled = false; B.add(dr);
    const r = base({ g, slow: 160, tau: 1.75, f: () => 256, hits: 0, at: { L: [0, 0, 0], ball: [0, 0, 0], water: [X, WY, .30], pad: [X, 1, -.02] },
      own: {
        init() { r.th = 0; r.w = 0; r.hits = 0; r.gate = 0; r.top = 0; r.acc = 0; D.forEach(d => { d.on = 0; }); },
        out: (t, y = PY - LT) => .034 * phiF((y - Y0) / L) * r.wave(t),
        step(dt, t) {
          const G = 46, e = r.amp(t); // gravity in scene units: 1 unit is 21 cm
          if (r.P.w === 'ball') { for (let i = 0; i < 4; i++) { const h = dt / 4, tt = t - dt + h * (i + 1), o = r.out(tt), v = (r.out(tt + .002) - r.out(tt - .002)) / .004; r.w += (-G / LT * sin(r.th) - .55 * r.w) * h; r.th += r.w * h; r.gate -= h; if (LT * sin(r.th) < o) { r.th = Math.asin(clamp(o / LT, -1, 1)); const kick = v > 0 ? 3.4 * e : 0; if (kick > .16 && r.gate <= 0) { r.w = kick / LT * (.85 + .3 * rnd()); r.hits++; r.gate = .12; } else r.w = max(r.w, v / LT, -r.w * .35); } r.top = max(r.top, r.th); } }
          else { r.acc += e * e * 95 * dt; for (const d of D) { if (d.on) { d.v[1] -= G * .55 * dt; for (let k = 0; k < 3; k++) d.p[k] += d.v[k] * dt; const q = Math.hypot(d.p[0], d.p[2]); if (d.p[1] < (q < RW ? WY : .004)) d.on = 0; } else if (r.acc > 1) { r.acc--; const sd = rnd() < .5 ? -1 : 1, a = (rnd() - .5) * 2.2; d.on = 1; d.p = [sd * (.075 + rnd() * .02), WY + .004, (rnd() - .5) * .05]; const v = (.5 + rnd() * .9) * e; d.v = [sd * v * cos(a) * .85, (1.6 + rnd() * 2.2) * sqrt(e), v * sin(a) * .85]; } } r.acc = min(r.acc, 3); }
        },
        draw(t) {
          const w = r.P.w === 'water', real = r.P.v === 'real'; A.visible = !w; B.visible = w; F1.rotation.z = w ? PI : 0; F1.position.y = w ? 1.332 : 0; const a = r.amp(t); uA.value = real ? 0 : .034 * r.wave(t); uC.value = real ? .034 * a : 0; blur.visible = real && a > .01; gh.forEach(q => { q.u.value = q.k * .034 * a; });
          const h = hit(t) * .62; k1.arm.rotation.z = -h; k2.arm.rotation.z = PI + h; pad.position.set(0, w ? .42 : 1.0, -.020 - .075 * r.pad(t)); pad.rotation.x = PI / 2;
          bp.set(PX - LT * sin(r.th), PY - LT * cos(r.th), 0); ball.position.copy(bp); th.rotation.z = -r.th; r.at.ball = [X + bp.x, bp.y, 0]; r.at.L = w ? [X - .058, .34, 0] : [X - .058, 1.16, 0]; r.at.pad = [X, w ? .42 : 1.02, -.03];
          wu.uR.value = .0075 * a; wu.uP.value = t * 26; let k = 0; for (const d of D) { if (d.on) M.makeTranslation(...d.p); else M.makeScale(0, 0, 0); dr.setMatrixAt(k++, M); } dr.instanceMatrix.needsUpdate = true;
        },
        tone: e => ['fork', e, 256], targets: () => [F1, A, B], swing: t => .6 * r.amp(t) } }); // real swing of the prong tips in mm
    return r;
  };

  /* ---------- 2 · drum ---------- */
  const J0 = x => { let s = 1, q = 1; for (let k = 1; k < 14; k++) { q *= -(x * x / 4) / (k * k); s += q; } return s; }, J1 = x => { let q = x / 2, s = q; for (let k = 1; k < 14; k++) { q *= -(x * x / 4) / (k * (k + 1)); s += q; } return s; };
  R.drum = (s, X, z = 0) => {
    const g = group(s, X, z), RD = .436, Y = .7155, a01 = 2.4048, a11 = 3.8317; g.add(K.part('drum', 'drum')); s.contact('drum', 0, 0, 0, g); const m0 = r => J0(a01 * r / RD), m1 = r => J1(a11 * r / RD) / .5819;
    const geo = (() => { const nr = 44, na = 120, P = [], A = [], G = [], I = []; for (let i = 0; i <= nr; i++) for (let j = 0; j < na; j++) { const r = RD * i / nr, a = TAU * j / na, h = .002, c = cos(a), n = sin(a); P.push(r * c, 0, r * n); A.push(m0(r), m1(r) * c); const d0 = (m0(r + h) - m0(max(0, r - h))) / (r > h ? 2 * h : h + r), d1 = (m1(r + h) - m1(max(0, r - h))) / (r > h ? 2 * h : h + r), q = r > .003 ? m1(r) / r : m1(.003) / .003; G.push(d0 * c, d0 * n, d1 * c * c + q * n * n, d1 * c * n - q * n * c); } for (let i = 0; i < nr; i++) for (let j = 0; j < na; j++) { const a = i * na + j, b = i * na + (j + 1) % na; I.push(a, b, a + na, b, b + na, a + na); } const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new T.Float32BufferAttribute(P.map((v, i) => i % 3 === 1 ? 1 : 0), 3)); q.setAttribute('md', new T.Float32BufferAttribute(A, 2)); q.setAttribute('gd', new T.Float32BufferAttribute(G, 4)); q.setIndex(I); return q; })();
    const uB = { value: new T.Vector2() }, sm = K.patch(new T.MeshPhysicalMaterial({ color: 0xf2efe6, roughness: .42, clearcoat: .25, clearcoatRoughness: .3, side: T.DoubleSide }), 'skin', { u: { uB }, vh: 'uniform vec2 uB;attribute vec2 md;attribute vec4 gd;varying float vRr;', vn: 'objectNormal=normalize(vec3(-gd.x*uB.x-gd.z*uB.y,1.,-gd.y*uB.x-gd.w*uB.y));', v: `transformed.y+=dot(md,uB);vRr=length(position.xz)/${RD};`, fh: 'varying float vRr;', f: 'diffuseColor.rgb*=1.-.10*smoothstep(.93,1.,vRr);' }), skin = K.mesh(geo, sm); skin.position.y = Y; s.own.push(sm); g.add(skin);
    const N = 190, RB = .0115, bm = new T.InstancedMesh(new T.SphereGeometry(RB, 16, 12), new T.MeshPhysicalMaterial({ roughness: .3, clearcoat: .5 }), N), Q = Array.from({ length: N }, () => ({ p: [0, 0, 0], v: [0, 0, 0] })), M = new T.Matrix4(), col = new T.Color(); bm.castShadow = true; bm.frustumCulled = false; const pal = [0xdc143c, 0xffb400, 0x1f74d6, 0x14a37f]; Q.forEach((_, i) => bm.setColorAt(i, col.set(pal[i % 4]))); g.add(bm);
    const bt = striker(g, .66, .815, 'beater'), hp = striker(g, -.60, .765, 'hand'); let rnd = K.rng(3); const disp = (x, z, t) => { const q = min(Math.hypot(x, z), RD); return r.b[0] * m0(q) + r.b[1] * (q > 1e-4 ? m1(q) * x / q : 0); };
    const r = base({ g, slow: 60, tau: .95, f: () => 110, at: { skin: [0, 0, 0], bead: [0, 0, 0] }, b: [0, 0], own: {
      init(P) { rnd = K.rng(3); Q.forEach(o => { const a = rnd() * TAU, q = .40 * sqrt(rnd()); o.p = [q * cos(a), RB, q * sin(a)]; o.v = [0, 0, 0]; }); r.top = 0; r.jump = 0; r.b = [0, 0]; },
      modes(t) { const e = r.amp(t), w = r.phase(t), c = r.P.h === 'edge' ? [.55, .85] : [1, 0]; r.b = [-.052 * e * c[0] * sin(w), -.040 * e * e * c[1] * sin(w * 1.59)]; },
      step(dt, t) {
        if (r.P.n === 0) { r.modes(t); return; } const e = r.amp(t), G = 26; r.modes(t); let top = 0; // 1 unit is 38 cm
        for (const o of Q) { o.v[1] -= G * dt; for (let k = 0; k < 3; k++) o.p[k] += o.v[k] * dt; let q = Math.hypot(o.p[0], o.p[2]); if (q > .415) { const nx = o.p[0] / q, nz = o.p[2] / q, d = o.v[0] * nx + o.v[2] * nz; o.p[0] = nx * .415; o.p[2] = nz * .415; if (d > 0) { o.v[0] -= 1.5 * d * nx; o.v[2] -= 1.5 * d * nz; } q = .415; }
          const c = r.P.h === 'edge' ? [.55, .85] : [1, 0], loc = e * (c[0] * m0(q) + c[1] * e * abs(m1(q) * o.p[0] / max(q, .01))), y = disp(o.p[0], o.p[2], t) + RB; if (o.p[1] <= y) { o.p[1] = y; const k = 3.0 * loc; if (k > .28 && rnd() < dt * 22) { o.v[1] = k * (.45 + .6 * rnd()); const a = rnd() * TAU; o.v[0] += .32 * loc * cos(a); o.v[2] += .32 * loc * sin(a); } else { o.v[1] = max(0, o.v[1]) * .2; const f = exp(-dt * 9); o.v[0] *= f; o.v[2] *= f; } } top = max(top, o.p[1] - RB); }
        r.jump = top; r.top = max(r.top, top);
      },
      draw(t) { r.modes(t); uB.value.set(...r.b); const ex = r.P.h === 'edge' ? .30 : 0; bt.position.x = .66 + ex; bt.arm.rotation.z = PI / 2 - hit(t) * .62; hp.arm.rotation.z = -PI / 2 + r.pad(t) * .75; bm.visible = r.P.n !== 0; let i = 0; for (const o of Q) bm.setMatrixAt(i++, M.makeTranslation(o.p[0], Y + o.p[1], o.p[2])); bm.instanceMatrix.needsUpdate = true; r.at.skin = [X - .12, Y + r.b[0], z + .22]; r.at.bead = [X + .05, Y + max(.05, r.jump), z]; },
      wave: t => r.amp(t) * -sin(r.phase(t)), tone: e => ['drum', e, r.P.h === 'edge' ? 118 : 110] } });
    return r;
  };

  /* ---------- 3 · guitar ---------- */
  R.guitar = (s, X, z = 0) => {
    const g = group(s, X, z), Y = .66, b = new T.Group(); b.position.y = Y; g.add(b); const bd = K.part('guitar', 'body'); b.add(bd); const st = new T.Group(); st.position.y = Y; st.add(K.part('guitar', 'stand'), K.part('guitar', 'pickarm'), K.part('guitar', 'padarm')); g.add(st);
    const k = 1.86, xs = .202 * k, xn = .852 * k, LS = xn - xs, px = .60, p = (px - xs) / LS, rad = [.0046, .0040, .0035, .0029, .0025, .0022], NM = 12, F0 = [82, 110, 147, 196, 247, 330], sy = (i, u) => -(i - 2.5) * K.lerp(.0108, .0076, u) * k, sz = u => K.lerp(.0135, .0098, u) * k, bn = Array.from({ length: NM }, (_, i) => 2 / ((i + 1) ** 2 * PI * PI * p * (1 - p)) * sin((i + 1) * PI * p));
    const sg = new T.CylinderGeometry(1, 1, 1, 10, 160, true).rotateZ(-PI / 2).translate(.5, 0, 0); const strs = F0.map((f, i) => { const u = { bA: { value: new Float32Array(NM) } }, m = K.patch(new T.MeshStandardMaterial({ color: i < 3 ? 0xb9783c : 0x9aa4ad, roughness: .26, metalness: .9 }), 'str', { u, vh: `uniform float bA[${NM}];`, v: `{float q=0.,l=0.;for(int i=0;i<${NM};i++){float w=sin(float(i+1)*3.14159265*position.x)*bA[i];q+=w;}l=abs(q);transformed.y=q+position.y*${rad[i]};transformed.z=position.z*${rad[i]}+min(l,.012);}` }), o = K.mesh(sg, m); const a = new T.Vector3(xs, sy(i, 0), sz(0)), c = new T.Vector3(xn, sy(i, 1), sz(1)), d = c.clone().sub(a); o.position.copy(a); o.quaternion.setFromUnitVectors(new T.Vector3(1, 0, 0), d.clone().normalize()); o.scale.x = d.length(); o.frustumCulled = false; b.add(o); s.own.push(m); return { o, u: u.bA.value }; });
    /* real speed: the string is seen as a clear, blurred spindle */
    const bg = new T.PlaneGeometry(1, 2, 80, 8).translate(.5, 0, 0), uW = { value: 0 }, bmm = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { w: uW, r: { value: .003 }, c: { value: new T.Vector3(.5, .3, .16) } }, vertexShader: 'uniform float w,r;varying float v;void main(){v=position.y;float e=w*sin(3.14159265*position.x)+r;vec4 p=vec4(position.x,position.y*e,.012*min(1.,w*60.)*sin(3.14159265*position.x),1.);gl_Position=projectionMatrix*modelViewMatrix*p;}', fragmentShader: 'uniform vec3 c;varying float v;void main(){float a=.20+.62*pow(abs(v),5.);gl_FragColor=vec4(c,a);}' }), bl = new T.Mesh(bg, bmm); bl.renderOrder = 5; bl.frustumCulled = false; b.add(bl); s.own.push(bmm);
    const pk = K.part('guitar', 'pick'), pd = K.part('guitar', 'gpad'); b.add(pk, pd); const H = .036;
    const r = base({ g, slow: 60, tau: 1.6, f: () => F0[r.P.s || 0], at: { str: [0, 0, 0], body: [X + .20, Y - .20, z + .02], nut: [X + xn, Y + .05, z], sad: [X + xs, Y - .06, z] }, own: {
      modes(t) { const h = H * r.force(); if (t < T0) { const q = K.smooth((t - T0 + .40) / .36); return bn.map(v => -v * h * q); } return bn.map((v, i) => { const a = r.env(t), d = t > r.tc ? 1 : exp(-(t - T0) / r.tau * i * .42); return -v * h * a * d * cos((i + 1) * r.phase(t)); }); },
      draw(t) {
        const u = r.P.s || 0, real = r.P.v === 'real' && t > T0, m = r.modes(t); strs.forEach((q, i) => { for (let n = 0; n < NM; n++) q.u[n] = i === u && !real ? m[n] : 0; q.o.visible = !(real && i === u && r.amp(t) > .02); }); r.m = m; bl.visible = !strs[u].o.visible; if (bl.visible) { bl.position.copy(strs[u].o.position); bl.quaternion.copy(strs[u].o.quaternion); bl.scale.copy(strs[u].o.scale); uW.value = H * r.amp(t) * abs(bn[0]) * 1.15; bmm.uniforms.r.value = rad[u]; bmm.uniforms.c.value.set(...(u < 3 ? [.55, .34, .18] : [.42, .47, .52])); }
        const y0 = sy(u, p), h = H * r.force(), q = t < T0 ? K.smooth((t - T0 + .40) / .36) : 0, away = t < T0 - .40 ? 1 - K.smooth((t - .02) / .12) : t < T0 ? 0 : K.smooth((t - T0) / .15); pk.position.set(px, y0 - h * q - (t >= T0 ? h * (1 - away) : 0) + .070 * away, -.020 + .014 * away); pd.position.set(1.24, 0, .008 + .030 * r.pad(t));
        r.at.str = [X + xs + LS * .5, Y + sy(u, .5) + (real ? 0 : m.reduce((a, v, i) => a + v * sin((i + 1) * PI * .5), 0)), z + .03];
      },
      wave(t) { const m = r.modes(t); return m.reduce((a, v, i) => a + v * sin((i + 1) * PI * .5), 0) / (H * .9); }, targets: () => [bd, ...strs.map(q => q.o)], swing: t => 2.2 * r.amp(t),
      tone(e, t) { return ['string', e, F0[r.P.s || 0], t < T0 ? null : bn.map((v, i) => i < 10 ? v * r.force() * r.env(t) * exp(-(t - T0) / r.tau * i * .42) : 0)]; } } });
    return r;
  };

  /* ---------- 4 · bottle ---------- */
  R.bottle = (s, X, z = 0) => {
    const I = LAB_ASSETS.bottle.inner, g = group(s, X, z), top = .985, yb = .045, ys = .70, prof = y => { for (let i = 1; i < I.length; i++) if (I[i][1] >= y && I[i][0] > .04) { const a = I[i - 1], b = I[i], q = b[1] - a[1] > 1e-6 ? (y - a[1]) / (b[1] - a[1]) : 0; return K.lerp(a[0], b[0], clamp(q, 0, 1)); } return .05; };
    /* tapped glass bends into an oval and back */
    const uG = { value: 0 }, vib = m => { s.own.push(m); return K.patch(m, 'oval', { u: { uG }, vh: 'uniform float uG;', v: '{float rr=length(position.xz);if(rr>.001){float c2=(position.x*position.x-position.z*position.z)/(rr*rr);transformed.xz+=normalize(position.xz)*uG*c2*sin(3.14159*clamp(position.y/.98,0.,1.));}}' }); }, gb = K.fresh('glass'), gf = K.fresh('glass'); gb.side = T.BackSide; gf.side = T.FrontSide; vib(gb); vib(gf); const b1 = K.part('bottle', 'bottle', { glass: gb }), b2 = K.part('bottle', 'bottle', { glass: gf }); b1.children[0].renderOrder = 2; b2.children[0].renderOrder = 7; g.add(b1, b2);
    const cs = new T.Mesh(new T.CircleGeometry(.34, 48).rotateX(-PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 p;void main(){float d=length(p);gl_FragColor=vec4(.05,.12,.16,.38*smoothstep(.34,.14,d));}' })); cs.position.y = .001; g.add(cs); s.hide.push(cs);
    const wm = vib(K.fresh('water')), wt = new T.MeshStandardMaterial({ color: 0x8fd4ee, roughness: .04, transparent: true, opacity: .62, depthWrite: false }); s.own.push(wt); const w = new T.Mesh(new T.BufferGeometry(), wm), ws = new T.Mesh(new T.CircleGeometry(1, 64).rotateX(-PI / 2), wt); w.renderOrder = 3; ws.renderOrder = 3.5; g.add(w, ws); let lvl = -1;
    const fill = y => { if (y === lvl) return; lvl = y; const P = I.filter(q => q[1] < y && q[0] < .1725 ).map(q => new T.Vector2(q[0], q[1])); P.push(new T.Vector2(prof(y), y)); w.geometry.dispose(); w.geometry = new T.LatheGeometry(P, 72); ws.scale.set(prof(y) * .995, 1, prof(y) * .995); ws.position.y = y; };
    const bl = K.part('bottle', 'blower'), bg = new T.Group(); bg.add(bl); bg.position.set(-.098, 1.012, 0); bg.rotation.z = -.10; g.add(bg); const po = K.part('tools', 'post'), fo = K.part('tools', 'foot'); po.scale.y = .92; po.position.set(-.366, .01, 0); fo.position.set(-.366, 0, 0); g.add(po, fo); const tp = striker(g, .24, .10), hd = K.part('tools', 'pad'), sl = K.part('tools', 'slider'), p2 = K.part('tools', 'post'), f2 = K.part('tools', 'foot'); hd.rotation.x = PI / 2; at(sl, [0, .42, -.50], [PI / 2, 0, 0]); p2.position.set(0, .02, -.50); p2.scale.y = .37; f2.position.set(0, 0, -.50); g.add(hd, sl, p2, f2);
    /* air: dots that move with the air. In the neck they swing far; below they are only squeezed a little. */
    const N = 620, rnd = K.rng(11), dg = new T.SphereGeometry(.0072, 10, 8), am = new T.InstancedMesh(dg, new T.MeshStandardMaterial({ roughness: .4 }), N), M = new T.Matrix4(), c = new T.Color(), C1 = new T.Color(0xdc143c), C2 = new T.Color(0x1f74d6), dots = []; while (dots.length < N) { const y = yb + .02 + rnd() * (top + .015 - yb - .02), R0 = prof(min(y, top)) - .012, x = (rnd() * 2 - 1) * .165, q = (rnd() * 2 - 1) * .165; if (Math.hypot(x, q) < R0 && (y > .74 || rnd() < .55)) dots.push([x, y, q, rnd() * TAU]); } am.renderOrder = 1; am.frustumCulled = false; dots.forEach((_, i) => am.setColorAt(i, C2)); g.add(am);
    const NJ = 90, jm = new T.InstancedMesh(new T.SphereGeometry(.0058, 8, 6), new T.MeshStandardMaterial({ color: 0x18a7c9, roughness: .4 }), NJ), J = Array.from({ length: NJ }, () => [rnd(), (rnd() - .5) * .020, (rnd() - .5) * .07]); jm.frustumCulled = false; g.add(jm);
    const vol = y => { let v = 0; for (let q = yb; q < y; q += .005) v += PI * prof(q) ** 2 * .005; return v; }, V1 = vol(ys + .06), SC = .30; // 1 unit is 30 cm
    const r = base({ g, slow: 100, tau: .55, f: () => r.blow() ? r.fa(r.P.l) : r.fg(r.P.l), at: { neck: [X + .05, .90, z], glass: [X + .186, .30, z], water: [X - .16, .2, z + .05], jet: [X - .10, 1.03, z] }, own: {
      blow: () => r.P.a === 'blow', level: l => yb + l / 100 * (.70 - yb), fa(l) { const V = max(.0006, V1 - vol(r.level(l))) * SC ** 3, A = PI * (.05 * SC) ** 2, Le = (.24 + 1.45 * .05) * SC; return 343 / TAU * sqrt(A / (V * Le)); }, fg: l => 1450 / sqrt(1 + 2.6 * pow(l / 100, 3)),
      init() { r.drive = r.blow(); r.slow = r.blow() ? 100 : 800; fill(r.level(r.P.l)); r.b = 0; r.x = 0; }, t1: () => T0 + 4.2, step(dt, t) { r.x += dt * (r.blow() && t > T0 - .25 && t < min(r.t1(), r.tc) + .05 ? 1 : 0); },
      draw(t) {
        fill(r.level(r.P.l)); r.drive = r.blow(); const yw = r.level(r.P.l), a = r.blow() ? r.amp(t) * sin(r.phase(t)) : 0, blow = r.blow() && t > T0 - .25 && t < min(r.t1(), r.tc) + .05, An = .0025; uG.value = r.blow() ? 0 : .016 * r.wave(t);
        for (let i = 0; i < N; i++) { const [x, y, q, ph] = dots[i]; if (y < yw + .012) { M.makeScale(0, 0, 0); am.setMatrixAt(i, M); continue; } const R0 = prof(min(y, top)), k = y > ys + .05 ? 1 : min(1, An / (R0 * R0)) * clamp((y - yw) / max(.05, ys - yw), 0, 1), d = .052 * a * k, j = .0016; M.makeTranslation(x + j * sin(t * 2.1 + ph), min(y + d, top + .09) + j * sin(t * 1.7 + ph * 3), q + j * cos(t * 1.9 + ph)); am.setMatrixAt(i, M); am.setColorAt(i, c.copy(C2).lerp(C1, K.smooth((y - ys) / .10))); } am.instanceMatrix.needsUpdate = true; am.instanceColor.needsUpdate = true;
        for (let i = 0; i < NJ; i++) { const [u0, y, q] = J[i], u = (u0 + r.x * 1.5) % 1, x = -.095 + u * .34; if (!blow || r.x === 0) M.makeScale(0, 0, 0); else M.makeTranslation(x, 1.008 + y * (1 + u) - (x + .095) * .10 + .040 * a * K.smooth((x + .06) / .16) + .012, q * (1 + .5 * u)); jm.setMatrixAt(i, M); } jm.instanceMatrix.needsUpdate = true;
        tp.arm.rotation.z = r.blow() ? -.62 : -hit(t) * .62; hd.position.set(0, .42, -.187 - .075 * r.pad(t)); r.at.neck = [X + .045, .90 + .04 * a, z]; r.at.water = [X - prof(yw) * .8, yw - .02, z + .08];
      },
      wave: t => r.amp(t) * sin(r.phase(t)), tone: (e, t) => r.blow() ? ['air', e, r.f()] : ['glass', e, r.f()] } });
    return r;
  };

  /* ---------- 5 · voice ---------- */
  R.voice = (s, X, XB) => {
    const g = group(s, X, 0), gb = group(s, XB, -.10); g.add(K.part('voice', 'cart'), K.part('voice', 'epi'), K.part('voice', 'ped')); s.contact('voice', 0, 0, 0, g); gb.add(K.part('voice', 'bustbase')); const bu = new T.Group(); bu.position.y = .0; bu.add(K.part('voice', 'bust'), K.part('voice', 'airway')); const mn = K.part('voice', 'mini'); bu.add(mn); bu.children[0].children.forEach(m => { m.renderOrder = 6; }); gb.add(bu); mn.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); s.own.push(o.material); } });
    const sm = K.smooth, YF = .86, Xi = y => y < .66 ? .15 : y < .78 ? K.lerp(.15, .135, sm((y - .66) / .12)) : y < 1.02 ? .158 : K.lerp(.158, .185, sm((y - 1.02) / .10)), Zi = y => y < .74 ? .152 : K.lerp(.152, .255, sm((y - .74) / .12)), Xo = y => y < .70 ? .183 : K.lerp(.183, .246, sm((y - .70) / .10)), Zo = y => y < .70 ? .183 : K.lerp(.183, .305, sm((y - .70) / .10));
    const PF = y => y < YF ? sm((y - .755) / .085) : 1 - sm((y - .893) / .022), PV = y => (y < .985 ? sm((y - .935) / .045) : 1 - sm((y - 1.0) / .06)) * .52;
    /* one side: lining from the windpipe over the vocal fold to the throat, and the cut face */
    const ny = 96, nf = 30, ysA = []; { let q = 0; const d = y => y > .74 && y < 1.04 ? 1 : .28, S = []; for (let y = .20; y <= 1.1001; y += .002) { q += d(y); S.push([y, q]); } for (let i = 0; i <= ny; i++) { const w = i / ny * q, e = S.find(p => p[1] >= w) || S[S.length - 1]; ysA.push(e[0]); } }
    const xin = (y, f, gL, gU) => { const Z = Zi(y), z = Z * sin(f), wall = Xi(y) * cos(f), q = PF(y), g0 = K.lerp(gL, gU, sm((y - .835) / .06)), fold = min(wall, .003 + g0 * (1 - sin(f)) * 1); return K.lerp(K.lerp(wall, fold, q), min(wall, .070 * (1 - .8 * sin(f)) + .01), PV(y)); };
    const colW = new T.Color(0xcf7d76), colF = new T.Color(0xf6ece2), colM = new T.Color(0xb24a43), colS = new T.Color(0xdc928b), tmp = new T.Color();
    const mk = (n, m) => { const q = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3).setUsage(T.DynamicDrawUsage)); q.setAttribute('normal', new T.BufferAttribute(new Float32Array(n * 3), 3).setUsage(T.DynamicDrawUsage)); q.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 3), 3)); const o = K.mesh(q, m); o.frustumCulled = false; g.add(o); return o; }, tissue = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .36, clearcoat: .6, clearcoatRoughness: .2, side: T.DoubleSide }), cutM = new T.MeshStandardMaterial({ vertexColors: true, roughness: .55, side: T.DoubleSide }); s.own.push(tissue, cutM);
    const sides = [-1, 1].map(sd => { const W = nf + 1, lin = mk((ny + 1) * W, tissue), idx = []; for (let i = 0; i < ny; i++) for (let j = 0; j < nf; j++) { const a = i * W + j, b = a + W; if (sd > 0) idx.push(a, a + 1, b, a + 1, b + 1, b); else idx.push(a, b, a + 1, a + 1, b, b + 1); } lin.geometry.setIndex(idx); const cL = lin.geometry.attributes.color; ysA.forEach((y, i) => { for (let j = 0; j <= nf; j++) { tmp.copy(colW).lerp(colF, sm((PF(y) - .72) / .28)).multiplyScalar((1 - .38 * sm(j / nf)) * (y < .74 ? K.lerp(.72, 1, sm((y - .22) / .4)) : 1)); cL.setXYZ(i * W + j, tmp.r, tmp.g, tmp.b); } });
      const nc = 7, cut = mk((ny + 1) * nc, cutM), ic = []; for (let i = 0; i < ny; i++) for (let j = 0; j < nc - 1; j++) { const a = i * nc + j, b = a + nc; if (sd > 0) ic.push(a, a + 1, b, a + 1, b + 1, b); else ic.push(a, b, a + 1, a + 1, b, b + 1); } cut.geometry.setIndex(ic); const cc = cut.geometry.attributes.color, cn = cut.geometry.attributes.normal; ysA.forEach((y, i) => { for (let j = 0; j < nc; j++) { const u = j / (nc - 1), m = sm((PF(y) - .25) / .5) * (u > .1 && u < .85 ? 1 : 0); tmp.copy(colS).lerp(colM, m); if (u < .1) tmp.lerp(colF, PF(y)); cc.setXYZ(i * nc + j, tmp.r, tmp.g, tmp.b); cn.setXYZ(i * nc + j, 0, 0, 1); } });
      const out = mk((ny + 1) * W, tissue); out.geometry.setIndex(idx); const cO = out.geometry.attributes.color, pO = out.geometry.attributes.position; ysA.forEach((y, i) => { for (let j = 0; j <= nf; j++) { const f = PI / 2 * j / nf; pO.setXYZ(i * W + j, sd * Xo(y) * cos(f), y, -Zo(y) * sin(f)); cO.setXYZ(i * W + j, colW.r, colW.g, colW.b); } }); out.geometry.computeVertexNormals();
      const rim = mk(W * 2, tissue), ir = []; for (let j = 0; j < nf; j++) ir.push(j, j + 1, W + j, j + 1, W + j + 1, W + j); rim.geometry.setIndex(ir); const yt = ysA[ny]; for (let j = 0; j <= nf; j++) { const f = PI / 2 * j / nf; for (const [o, a, b] of [[0, Xi(yt), Zi(yt)], [W, Xo(yt), Zo(yt)]]) { rim.geometry.attributes.position.setXYZ(o + j, sd * a * cos(f), yt, -b * sin(f)); rim.geometry.attributes.normal.setXYZ(o + j, 0, 1, 0); rim.geometry.attributes.color.setXYZ(o + j, colW.r, colW.g, colW.b); } } return { sd, lin, cut, W, nc }; });
    let last = ''; const shape = (gL, gU) => { const key = gL.toFixed(4) + gU.toFixed(4); if (key === last) return; last = key; for (const { sd, lin, cut, W, nc } of sides) { const p = lin.geometry.attributes.position, c = cut.geometry.attributes.position; for (let i = 0; i <= ny; i++) { const y = ysA[i], Z = Zi(y); for (let j = 0; j <= nf; j++) { const f = PI / 2 * j / nf; p.setXYZ(i * W + j, sd * xin(y, f, gL, gU), y, -Z * sin(f)); } const x0 = xin(y, 0, gL, gU), x1 = Xo(y); for (let j = 0; j < nc; j++) c.setXYZ(i * nc + j, sd * K.lerp(x0, x1, j / (nc - 1)), y, 0); } p.needsUpdate = c.needsUpdate = true; lin.geometry.computeVertexNormals(); } };
    const N = 260, rnd = K.rng(21), am = new T.InstancedMesh(new T.SphereGeometry(.0085, 10, 8), new T.MeshStandardMaterial({ color: 0x1597c4, roughness: .35 }), N), M = new T.Matrix4(), A = Array.from({ length: N }, () => ({ y: .2 + rnd() * 1.4, u: rnd() * 2 - 1, f: rnd() * 1.3 + .05 })); am.frustumCulled = false; g.add(am); const NW = 26, wm = new T.InstancedMesh(new T.SphereGeometry(.0052, 8, 6), new T.MeshStandardMaterial({ color: 0x1597c4, roughness: .35 }), NW); wm.frustumCulled = false; gb.add(wm); const way = new T.CatmullRomCurve3([[-.035, .16], [-.034, .30], [-.030, .40], [-.024, .47], [-.018, .545], [.010, .597], [.060, .612], [.150, .609], [.30, .60]].map(q => new T.Vector3(q[0], q[1], 0)));
    const r = base({ g, slow: 80, tau: 1, drive: true, f: () => r.P.p === 'high' ? 220 : 120, at: { fold: [X - .10, .85, .01], pipe: [X + .19, .40, 0], epi: [X, 1.36, -.10], mini: [XB - .0, .44, -.10], thy: [X + .24, 1.10, -.10], mouth: [XB + .15, .61, -.10] }, own: {
      mute: () => r.P.m === 'open', t1: () => T0 + 4.8, init() { r.q = 0; r.gap = r.P.m === 'open' ? .125 : .0; r.way = 0; },
      flow: t => t < T0 - .3 || t > r.t1() + .15 ? 0 : 1, gaps(t) { if (r.P.m === 'open') return [.125, .125]; const e = r.amp(t), w = r.phase(t); return [.044 * e * max(0, sin(w) + .15), .044 * e * max(0, sin(w - .9) + .15)]; },
      step(dt, t) { const [a, b] = r.gaps(t), o = min(a, b), fl = r.flow(t) * r.force(), Qf = r.P.m === 'open' ? .30 : .05 + 9 * o; r.way += dt * fl * .22; for (const p of A) { const v = fl * Qf * (p.y > 1.1 ? 1 : clamp(.15 / max(.05, xin(p.y, .3, a, b)), .8, 2.6)); p.y += v * dt * (r.P.m === 'open' ? 1.6 : 2.6); if (p.y > 1.62) { p.y = .19 + rnd() * .03; p.u = rnd() * 2 - 1; p.f = rnd() * 1.3 + .05; } } },
      draw(t) {
        const [a, b] = r.gaps(t), on = r.flow(t); shape(a, b); let i = 0; for (const p of A) { const yy = min(p.y, 1.1), x = xin(yy, p.f, a, b), z = Zi(yy) * sin(p.f) * .9, sp = p.y > 1.1 ? 1 + (p.y - 1.1) * .8 : 1, sc = p.y > 1.42 ? max(0, (1.62 - p.y) / .2) : 1, shut = yy > .80 && yy < .92 && min(a, b) < .010; if (shut) M.makeScale(0, 0, 0); else { M.makeScale(sc, sc, sc); M.setPosition(p.u * max(0, x - .010) * sp, p.y, -z); } am.setMatrixAt(i++, M); } am.instanceMatrix.needsUpdate = true;
        const pt = new T.Vector3(); for (let k = 0; k < NW; k++) { const u = (k / NW + r.way) % 1; way.getPoint(u, pt); const sc = on || u < .8 ? min(1, (1 - u) * 6) : 0; M.makeScale(sc, sc, sc); M.setPosition(pt.x, pt.y, pt.z + .006 * sin(k * 2.4)); wm.setMatrixAt(k, M); } wm.instanceMatrix.needsUpdate = true; mn.traverse(o => { if (o.isMesh) o.material.emissiveIntensity = .15 + .9 * r.env(t); });
      },
      wave: t => { const [a, b] = r.gaps(t); return r.P.m === 'open' ? 0 : (a + b) / .101; }, tone: (e, t) => r.P.m === 'open' ? ['breath', r.flow(t) * r.force(), 1] : ['voice', e, r.f()], targets: () => [g, gb] } });
    return r;
  };

  /* ---------- 6 · loudspeaker, a quarter cut away ---------- */
  R.speaker = (s, X, z = 0, yaw = -.5) => {
    const g = group(s, X, z, yaw), b = new T.Group(); b.position.y = .62; b.rotation.x = PI / 2; g.add(b); const st = K.part('speaker', 'sstand'); st.position.z = -.32; g.add(st); b.add(K.part('speaker', 'frame'), K.part('speaker', 'magnet')); const cone = K.part('speaker', 'cone'); b.add(cone); const uS = { value: 0 }, flex = n => { const m = K.patch(K.fresh(n), 'flex', { u: { uS }, vh: 'uniform float uS;', v: '{float r=length(position.xz);float w=r>.3?clamp((.428-r)/.056,0.,1.):clamp((.232-r)/.125,0.,1.);transformed.y+=uS*w*w*(3.-2.*w);}' }); m.side = T.DoubleSide; s.own.push(m); return m; }; b.add(K.part('speaker', 'surround', { rubber: flex('rubber'), spider: flex('spider') }));
    const cs = new T.Mesh(new T.CircleGeometry(.4, 40).rotateX(-PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 p;void main(){gl_FragColor=vec4(.05,.08,.12,.34*smoothstep(.40,.15,length(p)));}' })); cs.position.set(0, .001, -.32); g.add(cs); s.hide.push(cs);
    const c = cos(yaw), n = sin(yaw), W = (x, y, zz) => [X + x * c + zz * n, y, z - x * n + zz * c]; const r = base({ g, slow: 70, tau: 1, drive: true, f: () => 110, at: { cone: W(-.20, .66, -.06), magnet: W(.10, .80, -.33), frame: W(-.40, .86, 0) }, own: { t1: () => T0 + 4.2, draw(t) { uS.value = .036 * r.amp(t) * sin(r.phase(t)); cone.position.y = uS.value; }, tone: e => ['speaker', e, 110] } }); return r;
  };

  /* ---------- shared behaviour of the tabs ---------- */
  /* get() gives the rig that is in use. The clock runs in real time; only the picture of the fast vibration is slowed. */
  LAB.source = (s, get) => {
    s.reset = () => { s.t = 0; s.done = false; s.used = false; const r = get(); r.start(s.P); }; s.restart = s.reset;
    s.step = dt => { const r = get(); s.t += dt; if (s.auto && s.auto.touch && s.t >= T0 + s.auto.touch) r.touch(s.t); r.step(dt, s.t); if (s.t >= r.end()) { s.done = true; if (s.after) s.after(); } }; s.level = () => get().amp(s.t); s.hear = () => get().tone(s.done ? 0 : get().amp(s.t), s.t); s.vib = () => get().amp(s.t) > .02; s.touchNow = () => { const r = get(); if (s.t > T0 && !s.done && s.vib()) { r.touch(s.t); s.used = true; return true; } return false; };
    s.clock = () => s.done ? 'finished' : s.t <= T0 ? 'ready' : 't = ' + F(s.t - T0) + ' s'; return s;
  };
  /* Trace on the display: position of the vibrating part against time */
  LAB.trace = (mon, s, r, o) => {
    const k = Math.floor(s.t * 14) + '|' + s.done + JSON.stringify(s.P) + (o.key || ''); mon.set(k, (g, W, H) => {
      const C = LAB.C, x = 56, y = 86, w = W - 112, h = 262, m = y + h / 2, span = o.span || 6, X = t => x + (t / span) * w; LAB.txt(g, o.title, x, 44, 34, C.T, 720, 'left'); g.fillStyle = '#0d2434'; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(147,173,186,.75)'; for (let q = x + 6; q < x + w - 6; q += 22) g.fillRect(q, m - 1.5, 12, 3); LAB.txt(g, o.rest || 'rest position', x + w - 12, m + 22, 24, C.M, 600, 'right');
      g.strokeStyle = C.P; g.lineWidth = 5; g.lineJoin = 'round'; g.beginPath(); const te = min(s.t, span), n = 620; for (let i = 0; i <= n; i++) { const t = te * i / n, q = m - clamp(t < T0 && !o.pre ? 0 : r.wave(t), -1.15, 1.15) * h * .43; i ? g.lineTo(X(t), q) : g.moveTo(X(t), q); } g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(X(te), m - clamp(s.t < T0 && !o.pre ? 0 : r.wave(te), -1.15, 1.15) * h * .43, 8, 0, 7); g.fill();
      const v = s.vib(), c = (q, a, b, col) => { LAB.txt(g, a, q, 398, 27, C.M, 650); LAB.txt(g, b, q, 462, 52, col, 800); }; c(W * .27, o.what, v ? 'VIBRATING' : 'STILL', v ? C.H : C.M); c(W * .74, 'SOUND', v ? 'YES' : 'NO', v ? C.K : C.M); if (o.foot) LAB.txt(g, o.foot, W / 2, 522, 25, C.E, 650); });
  };
})();
/* ===== tabs ===== */
(function () {
  const LAB = window.LAB, F = LAB.fmt, vec = f => v => v.set(...f()), Q = [{ v: 1, label: 'Gentle' }, { v: 2, label: 'Medium' }, { v: 3, label: 'Hard' }], QN = ['', 'Gentle', 'Medium', 'Hard'];
  const VIEW = { key: 'v', type: 'choice', label: 'How you see it', def: 'slow', options: [{ v: 'slow', label: 'Slow motion' }, { v: 'real', label: 'Real speed' }] }, RED = 0xe2264a, BLUE = 0x1f7ae6;
  const cols = (s, x1, z1, x2, z2) => s.columns([['Vibration', RED, 'amber', x1, z1], ['Sound', BLUE, 'cyan', x2, z2]]);
  const state = s => s.vib() ? 'Vibrating' : 'Still', snd = s => s.vib() ? 'Yes' : 'No', per = r => F(r.f(), 0) + ' per second';

  /* ---------- 1 ---------- */
  LAB.tabs.push({
    nav: 'Tuning fork', title: 'A struck fork vibrates and makes sound', startLabel: 'Strike the fork', again: 'Strike again', table: true, tableTitle: 'Your trials', hold: 1.6,
    explain: 'To vibrate means to move quickly to and fro about a rest position. The prongs of a tuning fork do this 256 times each second, too fast to see. The ball and the water show that they really move.',
    params: [{ key: 'q', type: 'choice', label: 'How hard you strike', def: 2, physical: true, options: Q }, { key: 'w', type: 'choice', label: 'Test the prongs with', def: 'ball', physical: true, options: [{ v: 'ball', label: 'Hanging ball' }, { v: 'water', label: 'Bowl of water' }] }, VIEW, { key: 'touch', type: 'pad', label: 'Stop the vibration', options: [{ v: 'touch', label: 'Touch the prongs' }] }],
    reads: [{ k: 'v', label: 'Prongs', c: 'amber' }, { k: 's', label: 'Sound', c: 'cyan' }, { k: 'a', label: 'Prong tips swing by' }, { k: 'k', label: 'Test result', c: 'net' }],
    steps: ['Press “Strike the fork”, or click the fork. Watch the ball and listen.', 'While it sounds, press “Touch the prongs”. What happens to the sound?', 'Choose the bowl of water and strike again.', 'Switch to “Real speed”. Why do the prongs look blurred?', 'Drag to turn all the way round the model. Scroll or pinch to zoom.'],
    remember: ['Sound is produced by vibrating objects.', 'A vibration is a fast to-and-fro motion about a rest position.', 'When the vibration stops, the sound stops.'],
    auto: [{ set: { q: 2, w: 'ball', v: 'slow' }, say: 'The prongs kick the ball away again and again.' }, { set: { q: 3, w: 'ball', v: 'slow' }, touch: 1.8, say: 'A soft pad touches the prongs: no vibration, no sound.' }, { set: { q: 3, w: 'water', v: 'slow' }, say: 'Vibrating prongs splash the water.' }, { set: { q: 3, w: 'ball', v: 'real' }, say: 'At real speed the prongs are only a blur.' }],
    note: 'Prongs shown 160 × slower and much wider than real. The ball, the water drops and the fading are at real speed.',
    build() {
      const s = LAB.stage(), r = LAB.rigs.fork(s, -.42), mon = s.display(.86, -.62, -.28), c = cols(s, .74, .16, 1.0, .10); s.mic([.20, .98, .42], [-.36, .98, 0]); let log = [];
      Object.assign(s, { cam: { target: [.02, .77, 0], dir: [.10, .20, 1], w: 2.75, h: 1.72, wNarrow: 2.75, tNarrow: [.05, .77, 0] }, clear() { log = []; }, manual() { log = []; s.reset(); }, targets: () => r.targets(),
        after() { if (LAB.app.mode === 'manual') { log.push([QN[s.P.q], s.P.w === 'ball' ? r.hits + ' kicks' : 'Splashes', F(r.tc < 99 ? r.tc - LAB.T0 : r.end() - LAB.T0, 1) + ' s', s.used ? 'Yes' : 'No']); if (log.length > 5) log.shift(); } },
        sync() { r.draw(s.t); const e = s.level(); c.set([e, e]); LAB.trace(mon, s, r, { title: 'Position of a prong', what: 'PRONGS', span: r.end(), key: s.P.v, foot: s.P.v === 'real' ? 'recorded, then drawn 160 × slower' : '' }); },
        read: () => ({ r: { v: state(s), s: snd(s), a: F(r.swing(s.t), 2) + ' mm', k: s.P.w === 'ball' ? r.hits + (r.hits === 1 ? ' kick' : ' kicks') : s.vib() ? 'Water splashes' : 'Water is calm' }, table: { head: ['Strike', { t: 'Test', c: 'net' }, { t: 'Sound lasted', c: 'cyan' }, 'Touched?'], rows: log.length ? log : [['–', '–', '–', '–']] },
          verdict: s.vib() ? ['equation', 'Prongs vibrate → you hear sound', s.t > r.tp ? 'The soft pad takes the vibration away.' : 'The swing gets smaller, and the sound fades with it.'] : s.t <= LAB.T0 ? ['equation', 'At rest: no vibration, no sound', 'Predict: what will the ' + (s.P.w === 'ball' ? 'ball' : 'water') + ' do when the fork is struck?'] : ['equation rest', 'No vibration → no sound', s.used || r.tp < 99 ? 'The touch stopped the prongs, so the sound stopped at once.' : 'The prongs came to rest, so the sound ended.'] }),
        labels: [{ cls: 'amber', pr: 9, text: () => s.vib() ? 'Prong vibrates' : 'Prong at rest', at: vec(() => r.at.L), lift: 18 }, { cls: 'gold', pr: 7, text: () => s.P.w === 'ball' ? 'Table-tennis ball' : '', at: v => v.set(r.at.ball[0] - .05, r.at.ball[1] - .04, 0), lift: -40 }, { cls: 'cyan', pr: 6, text: () => s.P.w === 'water' ? 'Water' : '', at: vec(() => r.at.water), lift: -20 }, { cls: 'teal', pr: 8, text: () => r.tp < 99 ? 'Soft pad' : '', at: vec(() => r.at.pad), lift: -30 }, { pr: 2, text: 'Microphone', at: v => v.set(.22, 1.0, .42), lift: 16 }, ...c.labels] });
      return LAB.source(s, () => r);
    }
  });

  /* ---------- 2 ---------- */
  LAB.tabs.push({
    nav: 'Drum', title: 'A drum skin shakes, and the beads show it', startLabel: 'Hit the drum', again: 'Hit again', table: true, tableTitle: 'How high do the beads jump?', hold: 1.6,
    explain: 'The skin of a drum is stretched tightly over the shell. When you hit it, the skin moves up and down and pushes the air above it. Light beads on the skin make this motion easy to see.',
    params: [{ key: 'q', type: 'choice', label: 'How hard you hit', def: 2, physical: true, options: Q }, { key: 'h', type: 'choice', label: 'Where you hit', def: 'mid', physical: true, options: [{ v: 'mid', label: 'Centre' }, { v: 'edge', label: 'Near the edge' }] }, { key: 'n', type: 'choice', label: 'Beads on the skin', def: 1, physical: true, options: [{ v: 1, label: 'On' }, { v: 0, label: 'Off' }] }, { key: 'touch', type: 'pad', label: 'Stop the vibration', options: [{ v: 'touch', label: 'Lay the pad on the skin' }] }],
    reads: [{ k: 'v', label: 'Drum skin', c: 'amber' }, { k: 's', label: 'Sound', c: 'cyan' }, { k: 'j', label: 'Highest bead now', c: 'net' }, { k: 't', label: 'Highest jump', c: 'net' }],
    steps: ['Hit the drum gently, then hard. Compare the jumps in the table.', 'Look at the beads near the metal rim. Why do they jump less?', 'Hit the drum again and lay the pad on the skin at once.', 'Take the beads off and watch the shape of the skin.'],
    remember: ['In a drum, the stretched skin vibrates.', 'The skin is held at the rim, so it moves most in the middle.', 'A harder hit gives a larger vibration and a louder sound.'],
    auto: [{ set: { q: 1, h: 'mid', n: 1 }, say: 'A gentle hit: small jumps, quiet sound.' }, { set: { q: 3, h: 'mid', n: 1 }, say: 'A hard hit: high jumps, loud sound.' }, { set: { q: 3, h: 'mid', n: 1 }, touch: .45, say: 'The pad stops the skin, and the sound stops too.' }, { set: { q: 3, h: 'edge', n: 0 }, say: 'Without beads: the skin moves up and down.' }],
    note: 'Skin shown 60 × slower and wider than real. The beads fly at real speed. Simplified: only the two simplest movements of the skin.',
    build() {
      const s = LAB.stage(), r = LAB.rigs.drum(s, -.34, .06), mon = s.display(.98, -.70, -.38), c = cols(s, 1.04, .30, 1.29, .18); const best = {};
      Object.assign(s, { cam: { target: [.06, .66, 0], dir: [.06, .52, 1], w: 2.95, h: 1.75, wNarrow: 2.8, tNarrow: [.04, .66, 0] }, clear() { for (const k in best) delete best[k]; }, manual() { s.clear(); s.reset(); }, targets: () => r.targets(),
        after() { if (s.P.n && !s.used && LAB.app.mode === 'manual') best[s.P.q + s.P.h] = r.top; },
        sync() { r.draw(s.t); const e = s.level(); c.set([e, e]); LAB.trace(mon, s, r, { title: 'Position of the middle of the skin', what: 'SKIN', span: r.end() }); },
        read: () => ({ r: { v: state(s), s: snd(s), j: s.P.n ? F(r.jump * 38, 1) + ' cm' : 'No beads', t: s.P.n ? F(r.top * 38, 1) + ' cm' : 'No beads' }, table: { head: ['Hit', { t: 'Centre (cm)', c: 'net' }, { t: 'Near the edge (cm)', c: 'net' }], rows: [1, 2, 3].map(q => [QN[q], ...['mid', 'edge'].map(h => best[q + h] === undefined ? '–' : F(best[q + h] * 38, 1))]) },
          verdict: s.vib() ? ['equation', 'Skin vibrates → you hear sound', s.t > r.tp ? 'The pad takes the vibration away.' : 'The skin throws the beads up. They fall back because of gravity.'] : s.t <= LAB.T0 ? ['equation', 'At rest: no vibration, no sound', s.P.n ? 'Predict: which beads will jump highest?' : 'Watch the bare skin.'] : ['equation rest', 'No vibration → no sound', 'The skin is flat and still again.'] }),
        labels: [{ cls: 'amber', pr: 9, text: () => s.vib() ? 'Skin vibrates' : 'Skin at rest', at: vec(() => r.at.skin), lift: -34 }, { cls: 'gold', pr: 8, text: () => s.P.n && s.vib() ? 'Beads jump' : '', at: vec(() => r.at.bead), lift: 14 }, { cls: 'teal', pr: 7, text: () => r.tp < 99 ? 'Soft pad' : '', at: v => v.set(-.80, .86, .06), lift: 10 }, { pr: 3, text: 'Shell', at: v => v.set(-.34, .46, .52), lift: -16 }, ...c.labels] });
      return LAB.source(s, () => r);
    }
  });

  /* ---------- 3 ---------- */
  const SN = { 0: 'Thick', 2: 'Middle', 5: 'Thin' };
  LAB.tabs.push({
    nav: 'Guitar', title: 'A plucked string swings to and fro', startLabel: 'Pluck the string', again: 'Pluck again', table: true, tableTitle: 'Compare the strings', hold: 1.6,
    explain: 'A guitar string is held at both ends. The pick pulls it aside and lets go, and the string springs back and forth. The string shakes the thin wooden top, which moves much more air, so the sound is loud enough to hear.',
    params: [{ key: 's', type: 'choice', label: 'String', def: 0, physical: true, options: [0, 2, 5].map(v => ({ v, label: SN[v] })) }, { key: 'q', type: 'choice', label: 'How far you pull it', def: 3, physical: true, options: [{ v: 1, label: 'A little' }, { v: 2, label: 'Medium' }, { v: 3, label: 'Far' }] }, VIEW, { key: 'touch', type: 'pad', label: 'Stop the vibration', options: [{ v: 'touch', label: 'Touch the strings' }] }],
    reads: [{ k: 'v', label: 'String', c: 'amber' }, { k: 's', label: 'Sound', c: 'cyan' }, { k: 'f', label: 'Vibrations', c: 'net' }, { k: 'a', label: 'Middle swings by' }],
    steps: ['Pluck the thick string and watch its shape.', 'Find the two places where the string never moves.', 'Pluck it again and touch the strings. What do you hear?', 'Compare all three strings at the same pull.', 'Choose “Real speed”. This is what your eye sees on a real guitar.'],
    remember: ['In a stringed instrument, the string vibrates first.', 'The string is held still at both ends and swings in between.', 'The wooden body vibrates too and makes the sound louder.'],
    auto: [{ set: { s: 0, q: 3, v: 'slow' }, say: 'The pick pulls the string aside and lets go.' }, { set: { s: 5, q: 3, v: 'slow' }, say: 'The thin string vibrates faster.' }, { set: { s: 0, q: 3, v: 'slow' }, touch: 1.5, say: 'Touch the string: no vibration, no sound.' }, { set: { s: 0, q: 3, v: 'real' }, say: 'At real speed the string is a blur.' }],
    note: 'String shown 60 × slower and wider than real. The fading is at real speed. Only the plucked string moves here.',
    build() {
      const s = LAB.stage(), r = LAB.rigs.guitar(s, -1.13, .12), mon = s.display(1.0, -.78, -.30), c = cols(s, .96, .30, 1.22, .20), got = {}; mon.k = 0;
      Object.assign(s, { cam: { target: [-.08, .73, .05], dir: [.02, .16, 1], w: 2.75, h: 1.72, wNarrow: 2.8, tNarrow: [.02, .74, .05] }, clear() { for (const k in got) delete got[k]; }, manual() { s.clear(); s.reset(); }, targets: () => r.targets(),
        after() { if (LAB.app.mode === 'manual') got[s.P.s] = 1; },
        sync() { r.draw(s.t); const e = s.level(); c.set([e, e]); LAB.trace(mon, s, r, { title: 'Position of the middle of the string', what: 'STRING', span: r.end(), pre: true, key: s.P.v }); },
        read: () => ({ r: { v: state(s), s: snd(s), f: per(r), a: F(r.swing(s.t), 1) + ' mm' }, table: { head: ['String', { t: 'Vibrations each second', c: 'net' }, { t: 'Vibrates?', c: 'amber' }, { t: 'Sound?', c: 'cyan' }], rows: [[0, 82], [2, 147], [5, 330]].map(([k, f]) => got[k] ? [SN[k], String(f), 'Yes', 'Yes'] : [SN[k], '–', '–', '–']) },
          verdict: s.vib() ? ['equation', 'String vibrates → you hear sound', s.t > r.tp ? 'The soft pad takes the vibration away.' : 'The ends stay still. The part between them swings to and fro.'] : s.t <= LAB.T0 ? ['equation', 'At rest: no vibration, no sound', s.t > .2 ? 'The pick pulls the string aside. There is still no sound.' : 'Predict: when does the sound start, during the pull or after it?'] : ['equation rest', 'No vibration → no sound', 'The string is straight and still again.'] }),
        labels: [{ cls: 'amber', pr: 9, text: () => s.vib() ? 'String vibrates' : 'String', at: vec(() => r.at.str), lift: 62 }, { cls: 'teal', pr: 6, text: 'Held here', at: vec(() => r.at.nut), lift: 16 }, { cls: 'teal', pr: 6, text: 'Held here', at: vec(() => r.at.sad), lift: -34 }, { cls: 'gold', pr: 5, text: () => s.vib() ? 'Wooden top vibrates too' : 'Wooden top', at: vec(() => r.at.body), lift: -30 }, ...c.labels] });
      return LAB.source(s, () => r);
    }
  });

  /* ---------- 4 ---------- */
  LAB.tabs.push({
    nav: 'Air in a bottle', title: 'Air can vibrate too', startLabel: s => s.P.a === 'blow' ? 'Blow across the top' : 'Tap the bottle', again: 'Do it again', table: true, tableTitle: 'Vibrations each second', hold: 1.6,
    explain: 'Blow across a bottle and it hums. The glass hardly moves. It is the air in the neck that jumps in and out, because the air below acts like a spring. Flutes and whistles also use vibrating air.',
    params: [{ key: 'a', type: 'choice', label: 'What you do', def: 'blow', physical: true, options: [{ v: 'blow', label: 'Blow across' }, { v: 'tap', label: 'Tap the glass' }] }, { key: 'l', type: 'range', label: 'Water in the bottle', min: 0, max: 80, step: 20, fmt: v => v ? v + ' %' : 'Empty', def: 20, physical: true }, { key: 'q', type: 'choice', label: 'How strongly', def: 3, physical: true, options: Q }, { key: 'touch', type: 'pad', label: 'Stop it early', options: [{ v: 'touch', label: 'Stop now' }] }],
    reads: [{ k: 'w', label: 'What vibrates', c: 'amber' }, { k: 's', label: 'Sound', c: 'cyan' }, { k: 'f', label: 'Vibrations', c: 'net' }, { k: 'g', label: 'The rest' }],
    steps: ['Blow across the bottle. Watch the red dots in the neck.', 'Compare them with the blue dots further down.', 'Add water and blow again. Does the air vibrate faster or slower?', 'Now tap the glass. What vibrates this time?'],
    remember: ['Solids, liquids and gases can all vibrate and produce sound.', 'Blow across: the air in the neck vibrates.', 'Tap: the glass and the water vibrate.'],
    auto: [{ set: { a: 'blow', l: 0, q: 3 }, say: 'Blowing makes the air in the neck jump in and out.' }, { set: { a: 'blow', l: 60, q: 3 }, say: 'More water, less air: the air vibrates faster.' }, { set: { a: 'tap', l: 60, q: 3 }, say: 'Tapping makes the glass vibrate instead.' }],
    note: 'Air shown 100 × and glass 800 × slower, and wider than real. Air is really made of far more and far smaller particles.',
    build() {
      const s = LAB.stage(), r = LAB.rigs.bottle(s, -.30, .05), mon = s.display(.82, -.62, -.28), c = cols(s, .68, .18, .94, .10), log = {}, LV = [0, 20, 40, 60, 80];
      Object.assign(s, { cam: { target: [.06, .68, 0], dir: [.08, .13, 1], w: 2.65, h: 1.52, wNarrow: 2.5, tNarrow: [.08, .66, 0] }, clear() { for (const k in log) delete log[k]; }, manual() { s.clear(); s.reset(); }, targets: () => r.targets(),
        after() { if (LAB.app.mode === 'manual') log[s.P.a + s.P.l] = r.f(); },
        sync() { r.draw(s.t); const e = s.level(), b = s.P.a === 'blow'; c.set([e, e]); LAB.trace(mon, s, r, { title: b ? 'Position of the air in the neck' : 'Position of the glass wall', what: b ? 'AIR IN THE NECK' : 'GLASS', span: r.end() }); },
        read() { const b = s.P.a === 'blow', v = s.vib(); return { r: { w: v ? b ? 'Air in the neck' : 'Glass and water' : 'Nothing', s: snd(s), f: per(r), g: b ? 'Glass hardly moves' : 'Air is pushed by the glass' }, table: { head: ['Water', { t: 'Blow (air)', c: 'amber' }, { t: 'Tap (glass)', c: 'cyan' }], rows: LV.map(l => [l ? l + ' %' : 'Empty', ...['blow', 'tap'].map(a => log[a + l] ? F(log[a + l], 0) : '–')]) },
          verdict: v ? ['equation', b ? 'Air vibrates → you hear sound' : 'Glass vibrates → you hear sound', b ? 'The stream of air pushes the plug of air in the neck in and out.' : 'The wall bends in and out, so the round bottle turns slightly oval and back.'] : s.t <= LAB.T0 ? ['equation', 'At rest: no vibration, no sound', b ? 'Predict: what will vibrate, the glass, the water or the air?' : 'Predict: will the same thing vibrate as before?'] : ['equation rest', 'No vibration → no sound', b ? 'The stream has stopped, so the air comes to rest.' : 'The glass is still again.'] }; },
        labels: [{ cls: 'amber', pr: 9, text: () => s.P.a === 'blow' ? s.vib() ? 'Air in the neck vibrates' : 'Air in the neck' : '', at: vec(() => r.at.neck), lift: 0 }, { cls: 'amber', pr: 9, text: () => s.P.a === 'tap' ? s.vib() ? 'Glass vibrates' : 'Glass' : '', at: vec(() => r.at.glass), lift: 26 }, { cls: 'cyan', pr: 6, text: () => s.P.l ? 'Water' : '', at: vec(() => r.at.water), lift: -12 }, { cls: 'teal', pr: 7, text: () => s.P.a === 'blow' && s.t > .3 && s.vib() ? 'Stream of air' : '', at: vec(() => r.at.jet), lift: 26 }, ...c.labels] });
      return LAB.source(s, () => r);
    }
  });

  /* ---------- 5 ---------- */
  LAB.tabs.push({
    nav: 'Your voice', title: 'Your voice starts in your throat', startLabel: s => s.P.m === 'closed' ? 'Say “aah”' : 'Breathe out', again: 'Do it again', table: true, tableTitle: 'What you found', hold: 1.6,
    explain: 'Inside the voice box are two soft bands, the vocal folds. To speak, you bring them together and push air between them. They open and close many times each second. Put your fingers on your throat and hum: you can feel it.',
    params: [{ key: 'm', type: 'choice', label: 'Vocal folds', def: 'closed', physical: true, options: [{ v: 'closed', label: 'Together (speak)' }, { v: 'open', label: 'Apart (breathe)' }] }, { key: 'p', type: 'choice', label: 'Voice', def: 'low', physical: true, options: [{ v: 'low', label: 'Low' }, { v: 'high', label: 'High' }], show: s => s.P.m === 'closed' }, { key: 'q', type: 'choice', label: 'Breath', def: 3, physical: true, options: Q.map(q => ({ v: q.v, label: ['', 'Weak', 'Medium', 'Strong'][q.v] })) }, { key: 'touch', type: 'pad', label: 'Stop it early', options: [{ v: 'touch', label: 'Stop now' }], show: s => s.P.m === 'closed' }],
    reads: [{ k: 'v', label: 'Vocal folds', c: 'amber' }, { k: 's', label: 'Voice', c: 'cyan' }, { k: 'f', label: 'Vibrations', c: 'net' }, { k: 'a', label: 'Air from the lungs' }],
    steps: ['Press “Say aah”. Watch the folds open and close.', 'See how the air passes in small puffs.', 'Choose “Apart” and breathe out. Is there a voice now?', 'Turn the model and look down on the folds from above.', 'Now you: hum with your fingers on your throat, then stop.'],
    remember: ['The human voice is produced by the vibrating vocal folds.', 'Air from the lungs keeps them moving.', 'When you breathe quietly the folds are apart and do not vibrate.'],
    auto: [{ set: { m: 'closed', p: 'low', q: 3 }, say: 'The folds open and close: this is the start of your voice.' }, { set: { m: 'open', p: 'low', q: 2 }, say: 'Folds apart: air flows, but nothing vibrates.' }, { set: { m: 'closed', p: 'high', q: 3 }, say: 'A higher voice: the folds vibrate faster.' }],
    note: 'Voice box enlarged, cut open and seen from behind. Folds shown 80 × slower and wider than real. Simplified shapes.',
    build() {
      const s = LAB.stage(), r = LAB.rigs.voice(s, .10, -.86), mon = s.display(1.06, -.72, -.36), c = cols(s, .84, .26, 1.08, .16), log = {};
      Object.assign(s, { cam: { target: [-.02, .74, 0], dir: [.02, .24, 1], w: 2.78, h: 1.62, wNarrow: 2.85, tNarrow: [-.03, .74, 0] }, clear() { for (const k in log) delete log[k]; }, manual() { s.clear(); s.reset(); }, targets: () => r.targets(),
        after() { if (LAB.app.mode === 'manual') log[s.P.m === 'open' ? 'open' : s.P.p] = 1; },
        sync() { r.draw(s.t); const e = s.level(); c.set([e, e]); LAB.trace(mon, s, r, { title: 'Gap between the folds', rest: 'closed', what: 'VOCAL FOLDS', span: r.end() }); },
        read() { const o = s.P.m === 'open', v = s.vib(), fl = s.t > LAB.T0 && r.flow(s.t) && !s.done && s.t < r.tc; return { r: { v: v ? 'Vibrating' : o ? 'Apart, still' : 'Together, still', s: v ? 'Yes' : 'No', f: o ? 'None' : per(r), a: !fl ? 'Not flowing' : o ? 'Flows freely' : 'Comes in puffs' }, table: { head: ['Folds', { t: 'Vibrations each second', c: 'net' }, { t: 'Voice?', c: 'cyan' }], rows: [['low', 'Together, low', '120', 'Yes'], ['high', 'Together, high', '220', 'Yes'], ['open', 'Apart', '0', 'No']].map(([k, n, f, y]) => log[k] ? [n, f, y] : [n, '–', '–']) },
          verdict: v ? ['equation', 'Folds vibrate → you hear a voice', 'Air pushes the folds apart. They spring back and close again.'] : s.t <= LAB.T0 ? ['equation', 'At rest: no vibration, no voice', o ? 'Predict: is moving air enough to make a voice?' : 'Predict: what will the air do to the folds?'] : o ? [s.done ? 'equation rest' : 'equation', 'Air flows, but no vibration → no voice', 'Only a soft rush of breath can be heard.'] : ['equation rest', 'No vibration → no voice', 'The breath has stopped, so the folds are still.'] }; },
        labels: [{ cls: 'amber', pr: 9, text: () => s.vib() ? 'Vocal folds vibrate' : 'Vocal folds', at: vec(() => [r.at.fold[0] - .19, r.at.fold[1], 0]), lift: 26 }, { cls: 'teal', pr: 5, text: 'Windpipe', at: vec(() => r.at.pipe), lift: 6 }, { pr: 4, text: 'Epiglottis', at: vec(() => r.at.epi), lift: 14 }, { cls: 'amber', pr: 8, text: 'Voice box', at: vec(() => r.at.mini), lift: 0 }, { cls: 'cyan', pr: 3, text: () => s.vib() ? 'Sound comes out here' : '', at: vec(() => r.at.mouth), lift: 40 }, ...c.labels] });
      return LAB.source(s, () => r);
    }
  });

  /* ---------- 6 ---------- */
  const got = new Set(), MIS = {
    1: { n: 'Guitar', rig: 'guitar', x: -1.13, z: .1, fix: { s: 0, q: 3, v: 'slow' }, a: ['Tuning pegs', 'String', 'Metal stand'], ok: 1, at: r => [[r.at.nut[0] + .20, .72, r.at.nut[2]], r.at.str, [r.at.sad[0] + .02, .10, -.2]], no: ['The pegs only hold the string tight.', '', 'The stand only carries the guitar.'], yes: 'The plucked string vibrates first. It then shakes the wooden top.' },
    2: { n: 'Drum', rig: 'drum', x: -.34, z: .06, fix: { q: 3, h: 'mid', n: 1 }, a: ['Stretched skin', 'Legs', 'Beads'], ok: 0, at: r => [r.at.skin, [-.34 + .02, .14, .64], r.at.bead], no: ['', 'The legs only carry the drum.', 'The beads are thrown up by something else that moves.'], yes: 'The skin moves up and down. The beads only show its motion.' },
    3: { n: 'Bottle', rig: 'bottle', x: -.30, z: .05, fix: { a: 'blow', l: 40, q: 3 }, a: ['Glass', 'Water', 'Air in the neck'], ok: 2, at: r => [r.at.glass, r.at.water, r.at.neck], no: ['When you blow, the glass hardly moves.', 'The water stays calm when you blow.', ''], yes: 'Blowing makes the air in the neck jump in and out.' },
    4: { n: 'Voice', rig: 'voice', x: .10, z: -.86, fix: { m: 'closed', p: 'low', q: 3 }, a: ['Vocal folds', 'Windpipe', 'Epiglottis'], ok: 0, at: r => [r.at.fold, r.at.pipe, r.at.epi], no: ['', 'The windpipe only leads the air upwards.', 'The epiglottis covers the voice box when you swallow.'], yes: 'The vocal folds open and close and start your voice.' },
    5: { n: 'Loudspeaker', rig: 'speaker', x: -.34, z: .1, fix: { q: 3 }, a: ['Magnet', 'Metal frame', 'Cone'], ok: 2, at: r => [r.at.magnet, r.at.frame, r.at.cone], no: ['The heavy magnet stays still.', 'The stiff frame only holds the other parts.', ''], yes: 'An electric signal moves the coil and the cone in and out. The cone pushes the air.' }
  }, KEYS = [1, 2, 3, 4, 5];
  LAB.tabs.push({
    nav: 'Challenge', title: 'Which part makes the sound?', startLabel: 'Make the sound', again: 'Play it again', pips: 5, hold: 2.2, explain: 'Every sound starts with something that vibrates. Find the vibrating part in five objects. You can click A, B or C on the model.',
    params: [{ key: 'k', type: 'choice', label: 'Object', def: 1, physical: true, options: KEYS.map(v => ({ v, label: v + ' ' + MIS[v].n })) }, ...KEYS.map(k => ({ key: 'a' + k, type: 'choice', label: 'Which part vibrates first?', def: -1, show: s => s.P.k === k, options: MIS[k].a.map((t, i) => ({ v: i, label: 'ABC'[i] + ' ' + t })) })), { key: 'go', type: 'pad', label: 'Continue', options: [{ v: 'next', label: 'Next object' }] }],
    reads: [{ k: 'o', label: 'Object' }, { k: 'a', label: 'Your answer', c: 'net' }, { k: 'v', label: 'Vibration', c: 'amber' }, { k: 's', label: 'Sound', c: 'cyan' }],
    steps: ['Look at the object from all sides.', 'Press “Make the sound” and watch closely.', 'Choose A, B or C.', 'Can you find all five?'],
    remember: ['String, skin, air, vocal folds, cone: something always vibrates.', 'Parts that only hold or carry do not start the sound.', 'Stop the vibration and you stop the sound.'],
    auto: KEYS.map(k => ({ set: { k, ['a' + k]: -1 }, say: ['', 'Guitar: which part vibrates first?', 'Drum: which part vibrates first?', 'Bottle: what vibrates when you blow?', 'Voice: which part vibrates first?', 'Loudspeaker, cut open: which part vibrates?'][k] })),
    note: 'Slow motion, and wider than real. The sound fades at real speed.',
    build() {
      const s = LAB.stage(), made = {}, mon = s.display(1.04, -.78, -.34), c = cols(s, .98, .30, 1.24, .20), get = () => { const k = s.P.k, m = MIS[k]; if (!made[k]) { const h = s.root.children.length; made[k] = k === 4 ? LAB.rigs.voice(s, .10, -.86) : LAB.rigs[m.rig](s, m.x, m.z); made[k].parts = s.root.children.slice(h); } return made[k]; }, M = () => MIS[s.P.k], ans = () => s.P['a' + s.P.k], pts = () => M().at(get());
      Object.assign(s, { cam: { target: [-.04, .72, 0], dir: [.04, .24, 1], w: 2.85, h: 1.70, wNarrow: 2.8, tNarrow: [.02, .72, 0] }, passed: () => got, manual() { KEYS.forEach(k => { s.P['a' + k] = -1; }); s.reset(); }, targets: () => get().targets(),
        tap(hit, dist) { const d = pts().map((p, i) => [dist(p), i]).sort((a, b) => a[0] - b[0])[0]; if (d[0] < 46) { LAB.app.answer('a' + s.P.k, d[1]); return true; } return false; },
        onParam(k) { if (k[0] === 'a') { if (ans() === M().ok) { got.add(s.P.k); return 'play'; } } }, action(k, a) { if (a === 'next') { s.P.k = s.P.k % 5 + 1; s.P['a' + s.P.k] = -1; s.reset(); return 'stop'; } },
        sync() { const r = get(); for (const k in made) made[k].parts.forEach(o => { o.visible = +k === s.P.k; }); r.draw(s.t); const e = s.level(); c.set([e, e]); const a = ans(), m = M(), n = s.P.k; LAB.trace(mon, s, r, { rest: n === 4 ? 'closed' : '', title: `${n} · ${m.n}`, what: 'VIBRATION', span: r.end(), pre: n === 1, key: a, foot: a < 0 ? 'Which part vibrates first?' : a === m.ok ? 'CORRECT' : 'TRY AGAIN' }); },
        read() { const m = M(), a = ans(); return { r: { o: m.n, a: a < 0 ? 'Not yet' : m.a[a], v: s.vib() ? 'Yes' : 'No', s: snd(s) }, verdict: a < 0 ? ['equation', `Object ${s.P.k}: ${m.n}`, 'Which part vibrates first and starts the sound?'] : a === m.ok ? ['equation rest', 'Correct: ' + m.a[a], m.yes] : ['equation', 'Not yet', m.no[a] + ' Play the sound and look again.'] }; },
        labels: [0, 1, 2].map(i => ({ cls: 'amber', pr: 9 - i, text: () => { const a = ans(); return 'ABC'[i] + (a === i ? ' ' + M().a[i] + (a === M().ok ? ' ✓' : ' ✗') : ''); }, at: v => v.set(...pts()[i]), lift: 12 })).concat(c.labels) });
      const o = LAB.source(s, get), r0 = o.reset; o.reset = () => { Object.assign(s.P, M().fix); r0(); }; return o;
    }
  });
})();
/* ===== app ===== */
/* Interface, Auto/Manual control and the main loop. */
(function () {
  const E = LAB.engine, K = LAB.kit, $ = id => document.getElementById(id), el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.textContent = h; return e; };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const PAGES = ['fork', 'drum', 'guitar', 'bottle', 'voice', 'challenge'];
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
    if (!['dais', 'kit', 'tools', 'fork', 'drum', 'guitar', 'bottle', 'voice', 'speaker'].every(k => window.LAB_ASSETS && LAB_ASSETS[k])) { const m = $('msg'); m.hidden = false; m.textContent = 'The laboratory could not be loaded. Keep the assets folder next to index.html.'; return; }
    $('zin').onclick = () => E.zoom(.8); $('zout').onclick = () => E.zoom(1.25); $('home').onclick = () => E.home();
    $('gl').addEventListener('keydown', e => { const f = { ArrowLeft: () => E.orbit(-.12, 0), ArrowRight: () => E.orbit(.12, 0), ArrowUp: () => E.orbit(0, -.08), ArrowDown: () => E.orbit(0, .08), '+': () => E.zoom(.8), '=': () => E.zoom(.8), '-': () => E.zoom(1.25), '0': () => E.home(), ' ': A.play }[e.key]; if (f) { e.preventDefault(); f(); } });
    new IntersectionObserver(x => { visible = x[x.length - 1].isIntersecting; E.dirty = true; }).observe($('stage'));
    document.addEventListener('visibilitychange', () => { E.dirty = true; if (document.hidden) LAB.sound.hush(); });
    A.select(0); A.ready = true; requestAnimationFrame(frame);
  }
  start();
})();
