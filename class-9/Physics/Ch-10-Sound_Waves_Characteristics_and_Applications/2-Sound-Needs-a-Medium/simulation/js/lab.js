/* Sound Needs a Medium. Needs three.js r128 (three.min.js). Includes the three.js r128 OrbitControls add-on (MIT). */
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
/* Sources, media and listeners. Besides the shared behaviour every rig has
   recv(t) how much sound reaches the listener 0..1, and wave2(t) the vibration at the listener. */
(function () {
  const LAB = window.LAB, K = LAB.kit, T = THREE, { at, base, group } = LAB.tool, T0 = LAB.T0, { sin, cos, exp, sqrt, abs, PI, min, max } = Math, TAU = 2 * PI, clamp = K.clamp, R = LAB.rigs = {};
  const BLUE = new T.Color(0x2f86e0), DEEP = new T.Color(0x0a2f7a), PALE = new T.Color(0x9ccdf5), RED = new T.Color(0xdc143c);
  /* Many small balls that stand for the particles of a medium */
  const dots = (par, n, r, seg = 8) => { const m = new T.InstancedMesh(new T.SphereGeometry(r, seg, max(5, seg - 2)), new T.MeshStandardMaterial({ roughness: .4 }), n), M = new T.Matrix4(), c = new T.Color(); m.frustumCulled = false; for (let i = 0; i < n; i++) m.setColorAt(i, BLUE); par.add(m); return { m, put(i, x, y, z, k = 1) { M.makeScale(k, k, k); M.setPosition(x, y, z); m.setMatrixAt(i, M); }, tint(i, q) { m.setColorAt(i, q < 0 ? c.copy(BLUE).lerp(PALE, min(1, -q)) : c.copy(BLUE).lerp(DEEP, min(1, q))); }, done() { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }; };
  /* Loudspeaker of any size; it looks towards +x and its cone moves by u (in its own size) */
  const speaker = (s, par, x, y, k, stand = true) => { const g = new T.Group(), b = new T.Group(); b.rotation.z = -PI / 2; b.scale.setScalar(k); g.position.set(x, 0, 0); b.position.y = y; g.add(b); par.add(g); b.add(K.part('speakerfull', 'frame'), K.part('speakerfull', 'magnet')); const cone = K.part('speakerfull', 'cone'), uS = { value: 0 }; b.add(cone); const flex = n => { const m = K.patch(K.fresh(n), 'flex', { u: { uS }, vh: 'uniform float uS;', v: '{float r=length(position.xz);float w=r>.3?clamp((.428-r)/.056,0.,1.):clamp((.232-r)/.125,0.,1.);transformed.y+=uS*w*w*(3.-2.*w);}' }); m.side = T.DoubleSide; s.own.push(m); return m; }; b.add(K.part('speakerfull', 'surround', { rubber: flex('rubber'), spider: flex('spider') })); if (stand) { const p = K.part('tools', 'post'), f = K.part('tools', 'foot'), dx = -.32 * k; p.position.set(dx, 0, 0); p.scale.y = y - .255 * k + .01; f.position.set(dx, 0, 0); g.add(p, f); } g.move = u => { uS.value = cone.position.y = u; }; return g; };

  /* ---------- 1 · bell in a jar ---------- */
  R.jar = (s, X, px = .74) => {
    const g = group(s, X, 0); s.contact('jar', 0, 0, 0, g); g.add(K.part('jar', 'base'), K.part('jar', 'top'), K.part('jar', 'bell'), K.part('jar', 'jar')); const ham = K.part('jar', 'ham'), hp = new T.Group(); hp.add(ham); hp.position.set(-.055, .688, -.004); g.add(hp); const pu = K.part('jar', 'pump'); pu.position.set(px, 0, .06); g.add(pu);
    const dm = K.screen(256, 256), dial = new T.Mesh(new T.CircleGeometry(.0625, 48), dm); dial.position.set(px + .078, .305, .0675); g.add(dial); s.own.push(dm);
    const N = 460, d = dots(g, N, .0068), rnd = K.rng(9), A = Array.from({ length: N }, () => { let x, z; do { x = rnd() * 2 - 1; z = rnd() * 2 - 1; } while (x * x + z * z > 1); const a = rnd() * TAU, u = rnd() * 2 - 1, q = sqrt(1 - u * u), v = .16 + .14 * rnd(); return { p: [x * .262, .20 + rnd() * .72, z * .262], v: [v * q * cos(a), v * u, v * q * sin(a)] }; });
    const HZ = 8, SL = 2.2; const r = base({ g, slow: 100, f: () => 1180, p: 1, drive: true, at: { bell: [X + .10, .47, .05], jar: [X - .20, .98, .1], pump: [X + px + .078, .39, .06], air: [X - .19, .62, .12] }, own: {
      force: () => 1, t1: () => T0 + (r.P.k ? 6 : 8.5), init(P) { if (P.from !== undefined) r.p = P.from; r.H = [[0, r.p]]; }, then(t) { let a = 0, b = r.H.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (r.H[m][0] > t) b = m; else a = m; } return r.H[a][1]; }, goal: () => max(.01, r.P.l / 100),
      step(dt, t) { if (t > T0 + .8 || r.p < r.goal()) { const q = r.goal(); r.p += (q - r.p) * (1 - exp(-dt / (q < r.p ? 1.25 : .45))); } r.H.push([t, r.p]); for (const o of A) { for (let k = 0; k < 3; k++) o.p[k] += o.v[k] * dt; const q = Math.hypot(o.p[0], o.p[2]), top = .93 - .18 * max(0, q / .27 - .5); if (o.p[1] < .195) { o.p[1] = .195; o.v[1] = abs(o.v[1]); } if (o.p[1] > top) { o.p[1] = top; o.v[1] = -abs(o.v[1]); } if (q > .265) { const nx = o.p[0] / q, nz = o.p[2] / q, w = o.v[0] * nx + o.v[2] * nz; o.p[0] = nx * .265; o.p[2] = nz * .265; if (w > 0) { o.v[0] -= 2 * w * nx; o.v[2] -= 2 * w * nz; } } } },
      ring: t => { const q = ((t - T0) * HZ) % 1; return exp(-q * 1.8); }, recv: t => r.amp(t) * r.p, 
      draw(t) { const on = r.amp(t) > .02, w = (t - T0) * HZ / SL * TAU; hp.rotation.z = on ? -.035 - .045 * (1 - cos(w)) + .045 : .0; A.forEach((o, i) => d.put(i, ...o.p, i < r.p * N ? 1 : 0)); d.done(); dm.set((r.p * 100).toFixed(0), (c, W) => { c.fillStyle = '#fbfcfd'; c.fillRect(0, 0, W, W); const m = W / 2, an = v => (225 - v * 270) * PI / 180; c.strokeStyle = '#182c46'; for (let i = 0; i <= 10; i++) { const a = an(i / 10); c.lineWidth = i % 5 ? 3 : 7; c.beginPath(); c.moveTo(m + cos(a) * 104, m - sin(a) * 104); c.lineTo(m + cos(a) * (i % 5 ? 90 : 82), m - sin(a) * (i % 5 ? 90 : 82)); c.stroke(); } LAB.txt(c, '0', 62, 172, 26, '#182c46', 700); LAB.txt(c, '100', 190, 172, 26, '#182c46', 700); LAB.txt(c, 'kPa', m, 196, 28, '#182c46', 700); const a = an(r.p); c.strokeStyle = '#dc143c'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(m, m); c.lineTo(m + cos(a) * 84, m - sin(a) * 84); c.stroke(); c.fillStyle = '#182c46'; c.beginPath(); c.arc(m, m, 13, 0, 7); c.fill(); }); },
      wave: t => r.amp(t) * r.ring(t) * sin(t * 60), wave2: t => r.then(t) * r.amp(t) * r.ring(t) * sin(t * 60), tone: (e, t) => ['bell', r.recv(t), 1180, r.ring(t)] } }); return r;
  };

  /* ---------- 2 · air in a tube ---------- */
  R.air = (s, X) => {
    const g = group(s, X), Y = .62, L = 1.5, C = .62, b = new T.Group(); b.position.y = Y; g.add(b); b.add(K.part('tubes', 'ends'), K.part('tubes', 'tube')); const sp = speaker(s, g, -L / 2 - .012, Y, .355, false);
    const N = 1700, d = dots(b, N, .0074), rnd = K.rng(4), Q = Array.from({ length: N }, (_, i) => { let y, z; do { y = rnd() * 2 - 1; z = rnd() * 2 - 1; } while (y * y + z * z > 1); return [((i + rnd()) / N) * (L - .02) + .01, y * .160, z * .160, rnd()]; }).sort((a, c) => a[3] - c[3]), mk = K.mesh(new T.SphereGeometry(.021, 28, 20), new T.MeshPhysicalMaterial({ color: 0xdc143c, roughness: .3, clearcoat: .6 })), MX = .74, pin = K.mesh(new T.CylinderGeometry(.0026, .0026, .10, 10), K.material('red'), [MX - L / 2, .238, 0]), tip = K.mesh(new T.ConeGeometry(.012, .028, 20).rotateX(PI), K.material('red'), [MX - L / 2, .200, 0]); b.add(mk, pin, tip);
    const r = base({ g, slow: 200, f: () => 220, drive: true, at: { mark: [X + MX - L / 2, Y + .30, 0], src: [X - L / 2 - .05, Y + .17, 0], end: [X + L / 2 + .06, Y + .03, .02], gas: [X - .33, Y - .17, .1] }, own: {
      den: () => ({ full: 1, thin: .3, none: 0 })[r.P.m], clap: () => r.P.a === 'clap', t1: () => T0 + (r.clap() ? .55 : 5.2), end: () => T0 + (r.clap() ? 4 : 8.6), src(t) { const q = t - T0; if (q <= 0) return 0; return r.clap() ? r.force() * exp(-(((q - .28) / .11) ** 2)) : r.amp(t) * sin(r.phase(t)); }, lev(t) { return t < T0 ? 0 : r.clap() ? r.force() * exp(-(((t - T0 - .28) / .16) ** 2)) : r.amp(t); },
      recv: t => r.den() * r.lev(t - L / C), draw(t) { const A = .046, n = r.den() * N; sp.move(A / .355 * .55 * r.src(t)); for (let i = 0; i < N; i++) { const q = Q[i]; if (i >= n) { d.put(i, 0, 0, 0, 0); continue; } const x = q[0], e = r.src(t - x / C), e2 = r.src(t - (x + .012) / C); d.put(i, clamp(x + A * e, .006, L - .004) - L / 2, q[1], q[2]); d.tint(i, (e - e2) * A / .012 * 1.5); } d.done(); r.dx = r.den() ? A * r.src(t - MX / C) : 0; mk.visible = pin.visible = tip.visible = r.den() > 0; mk.position.set(MX - L / 2 + r.dx, 0, .10); r.at.mark[0] = X + MX - L / 2; r.front = r.den() ? clamp((t - T0) * C / L, 0, 1) : 0; },
      wave: t => r.src(t), wave2: t => r.den() * r.src(t - L / C), tone: (e, t) => r.clap() ? ['knock', r.recv(t), 420] : ['speaker', r.recv(t), 220] } }); return r;
  };

  /* ---------- 3 · string telephone ---------- */
  R.phone = (s, X) => {
    const g = group(s, X), Y = .80, mkCup = (x, ry) => { const c = new T.Group(); c.position.set(x, Y, 0); c.rotation.y = ry; const k = K.part('tubes', 'skin'); c.add(K.part('tubes', 'cup'), K.part('tubes', 'cstand'), k); g.add(c); c.skin = k; return c; }, c1 = mkCup(-.80, 0), c2 = mkCup(.80, PI), sp = speaker(s, g, -.86, Y, .20), mic = new T.Group(); { const m = K.part('kit', 'mic'), p = K.part('kit', 'micpost'), f = K.part('kit', 'micfoot'); m.position.y = Y; p.scale.y = Y - .05; p.position.x = f.position.x = .105; m.position.x = 0; mic.add(m, p, f); g.add(mic); }
    const tubeM = new T.MeshStandardMaterial({ color: 0xc9a86a, roughness: .8 }), str = K.mesh(new T.BufferGeometry(), tubeM); s.own.push(tubeM); g.add(str); const NB = 46, d = dots(g, NB, .0115, 14); d.m.castShadow = true; const clip = new T.Group(), p1 = K.part('tools', 'pad'), p2 = K.part('tools', 'pad'); p1.scale.set(.5, .6, .6); p2.scale.set(.5, .6, .6); p2.rotation.x = PI; clip.add(p1, p2); const cp = K.part('tools', 'post'), cf = K.part('tools', 'foot'); cp.position.z = cf.position.z = 0; clip.position.y = Y; const cs = new T.Group(); cs.add(cp, cf, clip); cs.position.x = 0; cp.scale.y = Y - .16; g.add(cs);
    let last = -1; const curve = (u, D, S) => [-.605 + D * u, Y - 4 * S * u * (1 - u), 0]; const r = base({ g, slow: 100, f: () => 160, drive: true, sl: 0, at: { str: [X, Y, 0], a: [X - .72, Y + .12, 0], b: [X + .72, Y + .12, 0], clip: [X, Y + .06, 0] }, own: {
      t1: () => T0 + 4.6, end: () => T0 + 6.2, C: 1.5, LS: 1.21, ef: () => ({ taut: .92, slack: .015, held: .02 })[r.P.m], src: t => r.amp(t) * sin(r.phase(t)), recv: t => r.ef() * r.amp(t - r.LS / r.C), fade: u => r.P.m === 'taut' ? 1 - .08 * u : r.P.m === 'slack' ? exp(-u * 14) : u < .47 ? 1 : .02,
      draw(t) { const S = r.P.m === 'slack' ? .30 : 0, D = r.P.m === 'slack' ? 1.0 : 1.21; if (S !== last) { last = S; str.geometry.dispose(); str.geometry = new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({ length: 25 }, (_, i) => new T.Vector3(...curve(i / 24, D, S)))), 80, .0042, 10); c2.position.x = -.605 + D + .195; mic.position.x = c2.position.x - .03; r.at.b[0] = X + c2.position.x - .08; } cs.visible = r.P.m === 'held'; const A = .024; for (let i = 0; i < NB; i++) { const u = (i + .5) / NB, e = r.fade(u) * r.src(t - u * r.LS / r.C), u2 = u + .02, e2 = r.fade(u2) * r.src(t - u2 * r.LS / r.C), q = curve(clamp(u + A * e / r.LS, 0, 1), D, S); d.put(i, ...q); d.tint(i, (e - e2) * 2.4); } d.done(); const u0 = r.src(t); sp.move(.03 * u0 / .2 * .6); c1.skin.position.x = A * .8 * u0; c2.skin.position.x = -A * .8 * r.ef() * r.src(t - r.LS / r.C); r.at.str = [X + .06 * (S > 0 ? -1.7 : 1), Y - S, 0]; },
      wave: t => r.src(t), wave2: t => r.ef() * r.src(t - r.LS / r.C), tone: (e, t) => ['voice', r.recv(t), 160] } }); return r;
  };

  /* ---------- 4 · water tank ---------- */
  R.tank = (s, X, Z = .02) => {
    const g = group(s, X, Z); s.contact('tank', 0, 0, 0, g); g.add(K.part('tank', 'frame'), K.part('tank', 'gravel')); const gb = K.part('tank', 'glassbox'); g.add(gb); const YW = .60, wm = K.fresh('water'), w = new T.Mesh(new T.BoxGeometry(1.428, YW - .062, .528), wm); w.position.y = (YW + .062) / 2; w.renderOrder = 3; g.add(w); const wt = new T.MeshStandardMaterial({ color: 0x86d0ee, roughness: .04, transparent: true, opacity: .5, depthWrite: false }), top = new T.Mesh(new T.PlaneGeometry(1.43, .53).rotateX(-PI / 2), wt); top.position.y = YW + .001; top.renderOrder = 5; g.add(top); s.own.push(wm, wt);
    const sp = new T.Group(), co = K.part('tank', 'ucone'); sp.add(K.part('tank', 'uspk'), co); const hy = new T.Group(); hy.add(K.part('tank', 'hydro')); g.add(sp, hy); const b1 = K.part('tank', 'bar'), b2 = K.part('tank', 'bar'); b1.position.set(-.55, .745, 0); b2.position.set(.46, .745, 0); g.add(b1, b2);
    const N = 1300, d = dots(g, N, .0076), rnd = K.rng(6), Q = Array.from({ length: N }, () => [(rnd() * 2 - 1) * .70, .115 + rnd() * (YW - .13), (rnd() * 2 - 1) * .25]), NA = 230, da = dots(g, NA, .0076), QA = Array.from({ length: NA }, () => [(rnd() * 2 - 1) * .72, YW + .03 + rnd() * .52, (rnd() * 2 - 1) * .25]); const C = 1.15, XS = -.52, XL = .46;
    const r = base({ g, slow: 200, f: () => 220, drive: true, at: { spk: [0, 0, 0], mic: [0, 0, 0], water: [X + .05, .30, Z + .27], air: [X + .02, .98, Z] }, own: {
      t1: () => T0 + 4.2, end: () => T0 + 6, same: () => r.P.a === r.P.b, ef: () => r.same() ? .85 : .03, dist: () => Math.hypot(XL - XS, r.same() ? 0 : .5), src: t => r.amp(t) * sin(r.phase(t)), recv: t => r.ef() * r.amp(t - r.dist() / C),
      draw(t) { const ys = r.P.a === 'water' ? .36 : .90, yl = r.P.b === 'water' ? .34 : .88; sp.position.set(-.52, ys, 0); hy.position.set(XL, yl, 0); co.position.x = .016 * r.src(t); const go = (P, o, k, on) => { for (let i = 0; i < P.length; i++) { const q = P[i], dx = q[0] - XS, dy = q[1] - ys, dz = q[2], l = Math.hypot(dx, dy, dz) + 1e-4; if (l < .10 || Math.hypot(q[0] - XL, q[2]) < .03 && q[1] > yl - .06) { o.put(i, 0, 0, 0, 0); continue; } const f = 1 / (1 + 1.1 * l) * on * k, tr = t - l / C, e = f * r.src(tr), e2 = f * r.src(tr - .012 / C), a = .040 * e / l; o.put(i, q[0] + dx * a, q[1] + dy * a, dz + dz * a); o.tint(i, (e - e2) * 7); } o.done(); }; go(Q, d, 1, r.P.a === 'water' ? 1 : .02); go(QA, da, 1, r.P.a === 'air' ? 1 : .02); r.at.spk = [X - .55, ys + .10, Z]; r.at.mic = [X + XL, yl + .06, Z]; },
      wave: t => r.src(t), wave2: t => r.ef() * r.src(t - r.dist() / C), tone: (e, t) => ['speaker', r.recv(t), 220] } }); return r;
  };

  /* ---------- 5 · race through four media ---------- */
  LAB.LANES = [{ k: 'steel', n: 'Steel', v: 5000, c: '#e6f1f6' }, { k: 'water', n: 'Water', v: 1480, c: '#5aa9ff' }, { k: 'air', n: 'Air', v: 343, c: '#5fe3cb' }, { k: 'none', n: 'Empty', v: 0, c: '#93adba' }];
  R.race = (s, X) => {
    const g = group(s, X, .06), L = 1.70, P = [[.20, .30], [.40, .10], [.60, -.10], [.80, -.30]]; s.contact('lanes', 0, 0, 0, g); g.add(K.part('lanes', 'rack')); const rnd = K.rng(12), lanes = LAB.LANES.map((q, i) => { const [y, z] = P[i], h = new T.Group(); h.position.set(0, y, z); g.add(h); if (i) h.add(K.part('lanes', 'pipe'), K.part('lanes', 'caps')); else h.add(K.part('lanes', 'steelrod')); const kn = K.part('lanes', 'knock'), ro = K.part('lanes', 'rod'), la = K.part('lanes', 'lamp'), bm = new T.MeshBasicMaterial({ color: 0xc3ccd2, toneMapped: false }), bu = K.part('lanes', 'bulb', { bulb: bm }); s.own.push(bm); kn.position.x = ro.position.x = -L / 2 - .10; la.position.x = bu.position.x = L / 2 + .125; la.rotation.y = bu.rotation.y = -PI / 2; h.add(kn, ro, la, bu); let d = null, D = []; if (i === 1 || i === 2) { const n = i === 1 ? 620 : 150; d = dots(h, n, .0060); D = Array.from({ length: n }, () => { const a = rnd() * TAU, u = .040 * sqrt(rnd()); return [(rnd() - .5) * (L - .08), u * cos(a), u * sin(a)]; }); } if (i === 1) { const w = new T.Mesh(new T.CylinderGeometry(.045, .045, L - .05, 40, 1, true).rotateZ(PI / 2), K.material('water')); w.renderOrder = 3; h.add(w); } const ring = K.mesh(new T.TorusGeometry(.058, .0085, 14, 56).rotateY(PI / 2), new T.MeshBasicMaterial({ color: 0xff8a00, toneMapped: false }), null, false); h.add(ring); return { q, h, ro, bm, d, D, ring }; });
    const r = base({ g, slow: 10, f: () => 1, tau: .1, SF: 10, at: { lane: i => [X - L / 2 + .16, P[i][0] + .05, P[i][1] + .06], end: i => [X + L / 2 + .12, P[i][0] + .03, P[i][1] + .06] }, own: {
      time: i => LAB.LANES[i].v ? r.P.d / LAB.LANES[i].v : Infinity, force: () => 1, end: () => T0 + r.time(2) * r.SF + 1.6, pos: (i, t) => LAB.LANES[i].v ? clamp((t - T0) / (r.time(i) * r.SF), 0, 1) : 0, amp: t => t < T0 || t > T0 + .35 ? 0 : 1, recv: t => { let e = 0; for (let i = 0; i < 3; i++) { const q = t - T0 - r.time(i) * r.SF; if (q > 0) e = max(e, exp(-q / .13)); } return e; }, last: t => { let k = 0; for (let i = 0; i < 3; i++) if (t - T0 > r.time(i) * r.SF) k = i; return k; },
      draw(t) { const kick = t < T0 - .15 ? 0 : t < T0 ? (t - T0 + .15) / .15 : max(0, 1 - (t - T0) / .25); lanes.forEach((o, i) => { const u = r.pos(i, t), on = t > T0 && u < 1 && i < 3; o.ro.position.x = -L / 2 - .10 + .026 * kick - .012; o.ring.visible = on; o.ring.position.x = min((u - .5) * L + (o.d ? .03 : 0), L / 2 - .02); const hit = i < 3 && u >= 1; o.bm.color.setHex(hit ? 0x12b85a : 0xc3ccd2); if (o.d) { const xp = (u - .5) * L; o.D.forEach((q, j) => { const e = on ? exp(-(((q[0] - xp) / .07) ** 2)) : 0; o.d.put(j, clamp(q[0] + .035 * e, -L / 2 + .03, L / 2 - .03), q[1], q[2]); o.d.tint(j, e * 1.4); }); o.d.done(); } }); },
      wave: t => r.amp(t), wave2: t => r.recv(t), tone: (e, t) => ['knock', r.recv(t), [980, 620, 400][r.last(t)]] } }); return r;
  };

  /* ---------- 6 · two astronauts ---------- */
  R.moon = (s, X) => {
    const g = group(s, X, .02); g.add(K.part('moon', 'ground')); s.contact('moon', 0, 0, 0, g); const man = d => { const m = new T.Group(); m.add(K.part('moon', 'astro'), K.part('moon', 'visor')); m.rotation.order = 'YXZ'; m.rotation.y = d > 0 ? 0 : PI; g.add(m); return m; }, a = man(1), b = man(-1), rings = Array.from({ length: 4 }, () => { const m = new T.Mesh(new T.TorusGeometry(.05, .005, 12, 48).rotateY(PI / 2), new T.MeshBasicMaterial({ color: 0xff7a00, transparent: true, opacity: .9, toneMapped: false, depthTest: false })); m.renderOrder = 9; g.add(m); return m; });
    const r = base({ g, slow: 80, f: () => 130, drive: true, at: { a: [0, 0, 0], b: [0, 0, 0], gap: [X, .95, 0] }, own: {
      t1: () => T0 + 3.8, end: () => T0 + 5, force: () => 1, near: () => r.P.m === 'touch', src: t => r.amp(t) * sin(r.phase(t)) * (.7 + .3 * sin(t * 5)), recv: t => r.near() ? .7 * r.amp(t - .1) : 0,
      draw(t) { const n = r.near(), th = n ? .278 : 0, sx = n ? .3625 : .47; a.position.set(-sx, .052, n ? .012 : 0); b.position.set(sx, .052, n ? -.012 : 0); a.rotation.z = b.rotation.z = -th; const e = r.amp(t), hx = n ? .13 : sx - .01, hy = .052 + .868 * cos(th); rings.forEach((m, i) => { const u = (max(0, t - T0) * .7 + i / 4) % 1; m.visible = e > .02 && (n || u < .5); if (n) { m.position.set(-.16 + .32 * u, hy, 0); m.scale.setScalar(.6 + .9 * sin(PI * u)); m.material.opacity = .9 * sin(PI * u); } else { m.position.set(-hx + .02 + .10 * u * 2, hy, 0); m.scale.setScalar(max(.05, 2.2 * sqrt(max(0, 1 - (u * 2) ** 2)))); m.material.opacity = .8 * (1 - u * 2); } }); r.at.a = [X - sx + (n ? .20 : 0), hy + .13, 0]; r.at.b = [X + sx - (n ? .20 : 0), hy + .13, 0]; r.at.gap = [X, n ? hy : .80, 0]; },
      wave: t => r.src(t), wave2: t => r.near() ? .7 * r.src(t - .1) : 0, tone: (e, t) => ['voice', r.recv(t), 130 + 14 * sin(t * 4)] } }); return r;
  };
})();
/* ===== tabs ===== */
(function () {
  const LAB = window.LAB, F = LAB.fmt, vec = f => v => v.set(...f()), RED = 0xe2264a, BLUE = 0x1f7ae6, T0 = LAB.T0;
  const cols = (s, x1, z1, x2, z2) => s.columns([['Source', RED, 'amber', x1, z1], ['Sound heard', BLUE, 'cyan', x2, z2]]), heard = s => LAB.heard(s.rec());
  const show = (s, r, c) => { r.draw(s.t); c.set([s.level(), s.rec()]); };

  /* ---------- 1 ---------- */
  const loud = p => p > .6 ? 'Clear' : p > .2 ? 'Quieter' : p > .045 ? 'Very faint' : 'Almost nothing';
  LAB.tabs.push({
    nav: 'Bell in a jar', title: 'Take the air away and the sound fades', startLabel: 'Ring the bell', again: 'Ring again', table: true, tableTitle: 'Your measurements', hold: 1.4,
    explain: 'An electric bell hangs inside a glass jar. A pump can take the air out. The hammer keeps hitting the bell all the time, but listen to what happens to the sound outside.',
    params: [{ key: 'l', type: 'range', label: 'Air left in the jar', min: 0, max: 100, step: 25, fmt: v => v ? v + ' %' : 'As little as possible', def: 100 }],
    reads: [{ k: 'b', label: 'Bell', c: 'amber' }, { k: 's', label: 'Sound outside', c: 'cyan' }, { k: 'p', label: 'Air pressure in the jar', c: 'net' }, { k: 'a', label: 'Air left' }],
    steps: ['Ring the bell with all the air in the jar.', 'Move the slider to the left. The pump takes air out. Watch the bell and listen.', 'Is the hammer still moving when the sound is gone?', 'Let the air back in. What comes back?', 'Drag to turn all the way round. Scroll or pinch to zoom.'],
    remember: ['Sound needs a medium: a material that carries the vibration.', 'A space with no material in it is called a vacuum.', 'Sound cannot travel through a vacuum.'],
    auto: [{ set: { l: 100, from: 1 }, say: 'Jar full of air: you hear the bell clearly.' }, { set: { l: 0, from: 1 }, say: 'The pump takes the air out: the sound fades, the bell still rings.' }, { set: { l: 100, from: .01 }, say: 'Air flows back in: the sound returns.' }],
    note: 'Hammer shown in slow motion. Air is really made of far more and far smaller particles. Simplified: sound that leaks through the cords is left out.',
    build() {
      const s = LAB.stage(), r = LAB.rigs.jar(s, -.52, .72), mon = s.display(.98, -.70, -.32), c = cols(s, .86, .08, 1.12, .0); const log = {};
      Object.assign(s, { cam: { target: [.06, .66, 0], dir: [.08, .17, 1], w: 2.80, h: 1.72, wNarrow: 2.7, tNarrow: [.06, .70, 0] }, clear() { for (const k in log) delete log[k]; }, manual() { delete s.P.from; s.clear(); s.reset(); }, targets: () => [r.g],
        onParam() { delete s.P.from; if (LAB.app.playing && !s.done) { s.t = Math.min(s.t, 2); r.H = r.H.filter(q => q[0] < s.t); return ''; } return 'play'; }, after() { if (LAB.app.mode === 'manual') log[s.P.l] = r.p; },
        sync() { show(s, r, c); LAB.duo(mon, s, r, { a: 'At the bell', b: 'Outside the jar', span: r.end() }); },
        read: () => ({ r: { b: s.vib() ? 'Ringing' : 'Still', s: s.vib() ? loud(r.p) : 'No', p: F(r.p * 101, 0) + ' kPa', a: F(r.p * 100, 0) + ' %' }, table: { head: ['Air left', { t: 'Bell', c: 'amber' }, { t: 'Sound outside', c: 'cyan' }], rows: [100, 75, 50, 25, 0].map(l => log[l] === undefined ? [l ? l + ' %' : 'About 1 %', '–', '–'] : [l ? l + ' %' : 'About 1 %', 'Rings', loud(log[l])]) },
          verdict: !s.vib() ? s.t <= T0 ? ['equation', 'The bell is still', 'Predict: what will you hear when the air is pumped out?'] : ['equation rest', r.p < .05 ? 'No medium → no sound' : 'Air carries the sound', r.p < .05 ? 'The bell was ringing, but there was almost nothing to carry its sound.' : 'The bell has stopped now.'] : r.p < .05 ? ['equation rest', 'Bell rings, but almost no sound', 'Nearly no air is left to carry the vibration to the glass.'] : r.p > r.goal() + .02 ? ['equation', 'Less air → less sound', 'The hammer hits as hard as before. Only the air is missing.'] : ['equation', 'Bell → air → glass → air → ear', 'The air in the jar carries the vibration to the glass, and the glass passes it on.'] }),
        labels: [{ cls: 'amber', pr: 9, text: () => s.vib() ? 'Bell rings' : 'Electric bell', at: vec(() => r.at.bell), lift: -42 }, { cls: 'cyan', pr: 6, text: () => r.p < .05 ? 'Almost a vacuum' : 'Air', at: vec(() => r.at.air), lift: 10 }, { pr: 5, text: 'Glass jar', at: vec(() => r.at.jar), lift: 14 }, { cls: 'teal', pr: 7, text: () => Math.abs(r.p - r.goal()) < .015 || s.t < T0 ? 'Vacuum pump' : r.p > r.goal() ? 'Pumping air out' : 'Letting air in', at: vec(() => r.at.pump), lift: 14 }, ...c.labels] });
      return LAB.source(s, () => r);
    }
  });

  /* ---------- 2 ---------- */
  LAB.tabs.push({
    nav: 'Inside the air', title: 'Particles pass the sound on', startLabel: s => s.P.a === 'clap' ? 'Send one push' : 'Play the tone', again: 'Send it again', table: true, tableTitle: 'What you found', hold: 1.4,
    explain: 'The loudspeaker pushes the air next to it. Those particles push their neighbours, and so on along the tube. The push travels all the way to the microphone, but each particle only swings about its own place.',
    params: [{ key: 'a', type: 'choice', label: 'What the loudspeaker does', def: 'clap', physical: true, options: [{ v: 'clap', label: 'One push' }, { v: 'tone', label: 'Steady tone' }] }, { key: 'm', type: 'choice', label: 'Inside the tube', def: 'full', physical: true, options: [{ v: 'full', label: 'Normal air' }, { v: 'thin', label: 'Thin air' }, { v: 'none', label: 'Vacuum' }] }],
    reads: [{ k: 'f', label: 'Sound has travelled', c: 'cyan' }, { k: 'd', label: 'Red particle moved by', c: 'amber' }, { k: 's', label: 'Sound arrives', c: 'cyan' }, { k: 'm', label: 'Medium', c: 'net' }],
    steps: ['Send one push. Follow the dark, crowded part along the tube.', 'Now watch only the red particle. Where is it at the end?', 'Play a steady tone and look for crowded and loose parts.', 'Choose “Vacuum” and try again. Why does nothing arrive?'],
    remember: ['The vibration travels through the medium. The medium itself stays where it is.', 'Particles are pushed together and pulled apart in turn.', 'No particles means nothing can pass the push on.'],
    auto: [{ set: { a: 'clap', m: 'full' }, say: 'One push runs along the tube. The red particle returns to its place.' }, { set: { a: 'tone', m: 'full' }, say: 'A steady tone: particles swing to and fro.' }, { set: { a: 'tone', m: 'none' }, say: 'Vacuum: the loudspeaker moves, but nothing arrives.' }],
    note: 'Very slow motion. Particles far bigger, fewer and swinging much wider than real. Their own random motion is left out so that you can see the push.',
    build() {
      const s = LAB.stage(), r = LAB.rigs.air(s, -.30), mon = s.display(1.0, -.74, -.32), c = cols(s, .92, .08, 1.18, .0), got = {}; s.mic([.50, .62, 0], [-.3, .62, 0]); const N = { full: 'Normal air', thin: 'Thin air', none: 'Vacuum' };
      Object.assign(s, { cam: { target: [-.02, .72, 0], dir: [.03, .16, 1], w: 2.80, h: 1.55, wNarrow: 2.85, tNarrow: [0, .72, 0] }, clear() { for (const k in got) delete got[k]; }, manual() { s.clear(); s.reset(); }, targets: () => [r.g], after() { if (LAB.app.mode === 'manual') got[s.P.m] = 1; },
        sync() { r.draw(s.t); c.set([s.done ? 0 : r.lev(s.t), s.rec()]); LAB.duo(mon, s, r, { a: 'Loudspeaker', b: 'Microphone', span: r.end() }); },
        read: () => ({ r: { f: s.P.m === 'none' ? 'Not at all' : F(r.front * 100, 0) + ' % of the tube', d: r.den() ? r.dx > .0008 ? 'a little to the right' : r.dx < -.0008 ? 'a little to the left' : 'nothing' : 'No particle', s: heard(s), m: N[s.P.m] }, table: { head: ['Inside', { t: 'Carries sound?', c: 'cyan' }, { t: 'Particles travel along?', c: 'amber' }], rows: ['full', 'thin', 'none'].map(k => got[k] ? [N[k], { full: 'Yes', thin: 'Yes, but weaker', none: 'No' }[k], k === 'none' ? 'None there' : 'No, they return'] : [N[k], '–', '–']) },
          verdict: s.t <= T0 ? ['equation', 'Loudspeaker at rest', 'Predict: will the red particle travel to the microphone?'] : s.P.m === 'none' ? ['equation' + (s.done ? ' rest' : ''), 'No medium → no sound arrives', 'The loudspeaker moves, but it has nothing to push.'] : s.done ? ['equation rest', 'The push arrived, the particle stayed', 'Sound carries energy along the tube. It does not carry the air along.'] : s.rec() > .045 ? ['equation', 'The vibration reaches the microphone', 'Particle after particle has passed it on.'] : ['equation', 'Each particle pushes the next one', 'Dark = crowded together. Pale = spread apart.'] }),
        labels: [{ cls: 'amber', pr: 9, text: () => r.den() ? 'One marked particle' : '', at: vec(() => r.at.mark), lift: 8 }, { cls: 'gold', pr: 7, text: 'Loudspeaker', at: vec(() => r.at.src), lift: 22 }, { cls: 'teal', pr: 7, text: 'Microphone', at: vec(() => r.at.end), lift: 40 }, { cls: 'cyan', pr: 5, text: () => ({ full: 'Air particles', thin: 'Few air particles', none: 'Vacuum: no particles' })[s.P.m], at: vec(() => r.at.gas), lift: -26 }, ...c.labels] });
      return LAB.source(s, () => r);
    }
  });

  /* ---------- 3 ---------- */
  const PN = { taut: 'Tight', slack: 'Loose', held: 'Held in the middle' };
  LAB.tabs.push({
    nav: 'String telephone', title: 'A solid can carry sound', startLabel: 'Speak into the cup', again: 'Speak again', table: true, tableTitle: 'When does it work?', hold: 1.4,
    explain: 'Two cups are joined by a string. The voice shakes the bottom of the first cup, the bottom pulls on the string, and the string shakes the second cup. This only works if the string can pass the pull along.',
    params: [{ key: 'm', type: 'choice', label: 'The string is', def: 'taut', physical: true, options: ['taut', 'slack', 'held'].map(v => ({ v, label: PN[v] })) }, { key: 'q', type: 'choice', label: 'Voice', def: 3, physical: true, options: [{ v: 1, label: 'Soft' }, { v: 2, label: 'Medium' }, { v: 3, label: 'Loud' }] }],
    reads: [{ k: 'a', label: 'First cup', c: 'amber' }, { k: 'b', label: 'Second cup', c: 'cyan' }, { k: 's', label: 'Sound arrives', c: 'cyan' }, { k: 'm', label: 'Medium', c: 'net' }],
    steps: ['Speak with a tight string. Follow the dark spots along it.', 'Make the string loose and speak again.', 'Tighten it, then let the soft clamp hold it in the middle.', 'Build one at home with two paper cups and a long thread.'],
    remember: ['Solids carry sound very well.', 'A tight string passes the vibration on. A loose one cannot.', 'You can hear a train through its rails, or a knock through a table.'],
    auto: [{ set: { m: 'taut', q: 3 }, say: 'Tight string: the vibration runs to the second cup.' }, { set: { m: 'slack', q: 3 }, say: 'Loose string: the vibration dies out at once.' }, { set: { m: 'held', q: 3 }, say: 'Clamp on the string: nothing gets past it.' }],
    note: 'Slow motion, and movement much wider than real. Simplified: sound that goes directly through the air between the cups is left out.',
    build() {
      const s = LAB.stage(), r = LAB.rigs.phone(s, -.44), mon = s.display(1.17, -.78, -.34), c = cols(s, .98, .08, 1.24, .0), got = {};
      Object.assign(s, { cam: { target: [.02, .69, 0], dir: [.03, .16, 1], w: 3.0, h: 1.72, wNarrow: 2.95, tNarrow: [-.02, .76, 0] }, clear() { for (const k in got) delete got[k]; }, manual() { s.clear(); s.reset(); }, targets: () => [r.g], after() { if (LAB.app.mode === 'manual') got[s.P.m] = 1; },
        sync() { show(s, r, c); LAB.duo(mon, s, r, { a: 'First cup', b: 'Second cup', span: r.end() }); },
        read: () => ({ r: { a: s.vib() ? 'Vibrating' : 'Still', b: heard(s) === 'No' ? 'Still' : 'Vibrating', s: heard(s), m: 'String (solid)' }, table: { head: ['String', { t: 'First cup', c: 'amber' }, { t: 'Second cup', c: 'cyan' }], rows: ['taut', 'slack', 'held'].map(k => got[k] ? [PN[k], 'Vibrated', k === 'taut' ? 'Vibrated' : 'Still'] : [PN[k], '–', '–']) },
          verdict: s.t <= T0 ? ['equation', 'Nobody is speaking', { taut: 'Predict: will the second cup vibrate?', slack: 'Predict: can a loose string pull on the cup?', held: 'Predict: can the vibration get past the clamp?' }[s.P.m]] : s.P.m === 'taut' ? [s.done ? 'equation rest' : 'equation', 'Cup → string → cup', 'The tight string is the medium. It carries the voice across.'] : [s.done ? 'equation rest' : 'equation', 'The vibration does not get through', s.P.m === 'slack' ? 'A loose string gives way, so it cannot pull on the second cup.' : 'The soft clamp takes the vibration out of the string.'] }),
        labels: [{ cls: 'amber', pr: 8, text: () => s.vib() ? 'First cup vibrates' : 'First cup', at: vec(() => r.at.a), lift: 16 }, { cls: 'cyan', pr: 8, text: () => heard(s) !== 'No' ? 'Second cup vibrates' : 'Second cup', at: vec(() => r.at.b), lift: 16 }, { cls: 'gold', pr: 6, text: () => PN[s.P.m] === 'Held in the middle' ? '' : PN[s.P.m] + ' string', at: vec(() => r.at.str), lift: -26 }, { cls: 'teal', pr: 7, text: () => s.P.m === 'held' ? 'Soft clamp' : '', at: vec(() => r.at.clip), lift: 26 }, ...c.labels] });
      return LAB.source(s, () => r);
    }
  });

  /* ---------- 4 ---------- */
  const WN = { water: 'under water', air: 'in air' };
  LAB.tabs.push({
    nav: 'Under water', title: 'A liquid can carry sound too', startLabel: 'Play the sound', again: 'Play again', table: true, tableTitle: 'Loudspeaker and microphone', hold: 1.4,
    explain: 'Water particles are close together and pass a push on quickly. Whales and dolphins call to each other through the sea. At the surface something surprising happens: most of the sound is turned back.',
    params: [{ key: 'a', type: 'choice', label: 'Loudspeaker', def: 'water', physical: true, options: [{ v: 'water', label: 'Under water' }, { v: 'air', label: 'In air' }] }, { key: 'b', type: 'choice', label: 'Microphone', def: 'water', physical: true, options: [{ v: 'water', label: 'Under water' }, { v: 'air', label: 'In air' }] }, { key: 'q', type: 'choice', label: 'Loudness', def: 3, physical: true, options: [{ v: 1, label: 'Low' }, { v: 2, label: 'Medium' }, { v: 3, label: 'High' }] }],
    reads: [{ k: 'l', label: 'Loudspeaker', c: 'amber' }, { k: 's', label: 'Sound arrives', c: 'cyan' }, { k: 'm', label: 'Path of the sound', c: 'net' }, { k: 'r', label: 'At the surface' }],
    steps: ['Play the sound with both devices under water.', 'Lift only the microphone into the air. What changes?', 'Lift the loudspeaker too. Does it work again?', 'Fill all four rows of the table.', 'In a swimming pool, why do voices from outside sound so faint under water?'],
    remember: ['Liquids carry sound well.', 'Gases carry sound too.', 'Little sound crosses from water to air, or from air to water.'],
    auto: [{ set: { a: 'water', b: 'water', q: 3 }, say: 'Both under water: the sound arrives.' }, { set: { a: 'water', b: 'air', q: 3 }, say: 'Microphone in air: most sound stays in the water.' }, { set: { a: 'air', b: 'air', q: 3 }, say: 'Both in air: the sound arrives again.' }],
    note: 'Very slow motion. Particles far bigger, fewer and swinging wider than real. Simplified: the same speed is drawn in air and water, and echoes from the walls are left out.',
    build() {
      const s = LAB.stage(), r = LAB.rigs.tank(s, -.36), mon = s.display(1.02, -.76, -.34), c = cols(s, .84, .08, 1.10, .0), got = {}, KS = ['water|water', 'water|air', 'air|water', 'air|air'], UP = q => q === 'water' ? 'Under water' : 'In air';
      Object.assign(s, { cam: { target: [-.02, .65, 0], dir: [.04, .20, 1], w: 2.9, h: 1.74, wNarrow: 2.85, tNarrow: [-.03, .72, 0] }, clear() { for (const k in got) delete got[k]; }, manual() { s.clear(); s.reset(); }, targets: () => [r.g], after() { if (LAB.app.mode === 'manual') got[s.P.a + '|' + s.P.b] = 1; },
        sync() { show(s, r, c); LAB.duo(mon, s, r, { a: 'Loudspeaker', b: 'Microphone', span: r.end() }); },
        read: () => ({ r: { l: s.vib() ? 'Vibrating' : 'Still', s: s.P.a !== s.P.b && s.rec() > .008 ? 'Hardly any' : heard(s), m: s.P.a === s.P.b ? s.P.a === 'water' ? 'Water only' : 'Air only' : s.P.a === 'water' ? 'Water, then air' : 'Air, then water', r: s.P.a === s.P.b ? 'Not crossed' : 'Mostly turned back' }, table: { head: [{ t: 'Loudspeaker', c: 'amber' }, 'Microphone', { t: 'Sound arrives?', c: 'cyan' }], rows: KS.map(k => { const [a, b] = k.split('|'); return [UP(a), UP(b), got[k] ? a === b ? 'Yes' : 'Hardly any' : '–']; }) },
          verdict: s.t <= T0 ? ['equation', `From ${WN[s.P.a]} to ${WN[s.P.b]}`, 'Predict: will the microphone pick up the sound?'] : s.P.a === s.P.b ? [s.done ? 'equation rest' : 'equation', s.P.a === 'water' ? 'Water carries the sound' : 'Air carries the sound', s.P.a === 'water' ? 'Particle after particle passes the push on through the water.' : 'The air above the tank is a medium too.'] : [s.done ? 'equation rest' : 'equation', 'The surface turns most sound back', 'Water is about 800 times denser than air, so the push hardly passes from one to the other.'] }),
        labels: [{ cls: 'amber', pr: 9, text: 'Loudspeaker', at: vec(() => r.at.spk), lift: 14 }, { cls: 'teal', pr: 8, text: 'Microphone', at: vec(() => r.at.mic), lift: 14 }, { cls: 'cyan', pr: 6, text: 'Water', at: vec(() => r.at.water), lift: -10 }, { pr: 4, text: 'Air', at: vec(() => r.at.air), lift: 6 }, ...c.labels] });
      return LAB.source(s, () => r);
    }
  });

  /* ---------- 5 ---------- */
  LAB.tabs.push({
    nav: 'Sound race', title: 'Which medium carries sound fastest?', startLabel: 'Knock on all four', again: 'Race again', table: true, tableTitle: 'Results of the race', hold: 2.2,
    explain: 'Four lanes get the same knock at the same moment: a steel bar, a pipe full of water, a pipe full of air and an empty pipe. A lamp lights when the knock arrives at the far end.',
    params: [{ key: 'd', type: 'range', label: 'Each lane stands for', min: 100, max: 300, step: 100, fmt: v => v + ' m', def: 200, physical: true }],
    reads: [{ k: 'k0', label: 'Steel' }, { k: 'k1', label: 'Water', c: 'cyan' }, { k: 'k2', label: 'Air', c: 'teal' }, { k: 'k3', label: 'Empty pipe', c: 'amber' }],
    steps: ['Guess the order first. Then knock.', 'Write down the times from the table.', 'Make the lanes longer. What happens to the times?', 'Why does the lamp of the empty pipe never light?'],
    remember: ['Sound usually travels fastest in solids, slower in liquids and slowest in gases.', 'In air at 20 °C it travels about 343 m in one second.', 'In a vacuum there is no sound at all.'],
    auto: [{ set: { d: 200 }, say: 'Steel wins, water is second, air is last. The empty pipe never finishes.' }, { set: { d: 100 }, say: 'Shorter lanes: every time is halved, but the order stays the same.' }],
    note: 'Shown 10 × slower than real. The lanes are not drawn to scale. Rounded values for a steel bar, and for water and air at about 20 °C.',
    build() {
      const s = LAB.stage(), r = LAB.rigs.race(s, -.28), mon = s.display(1.12, -.80, -.36), L = LAB.LANES, tm = i => L[i].v ? F(r.time(i), i ? i > 1 ? 2 : 3 : 3) + ' s' : 'never', real = () => Math.max(0, (s.t - T0) / r.SF); let done = null;
      const stat = i => !L[i].v ? s.t > T0 ? 'Nothing arrives' : 'Ready' : r.pos(i, s.t) >= 1 ? 'Arrived: ' + tm(i) : s.t > T0 ? F(r.pos(i, s.t) * s.P.d, 0) + ' m' : 'Ready';
      Object.assign(s, { cam: { target: [.02, .62, 0], dir: [.10, .22, 1], w: 3.15, h: 1.78, wNarrow: 3.0, tNarrow: [.02, .68, 0] }, clear() { done = null; }, manual() { done = null; s.reset(); }, targets: () => [r.g], after() { if (LAB.app.mode === 'manual') done = s.P.d; },
        sync() { r.draw(s.t); mon.set(Math.floor(s.t * 14) + '|' + s.P.d + s.done, (g, W) => { const C = LAB.C; LAB.txt(g, 'Real time since the knock', 56, 46, 32, C.T, 700, 'left'); LAB.txt(g, F(real(), 3) + ' s', W - 56, 46, 44, C.E, 800, 'right'); L.forEach((q, i) => { const y = 104 + i * 104, u = r.pos(i, s.t); LAB.txt(g, q.n, 56, y + 24, 34, q.c, 750, 'left'); g.fillStyle = '#0d2434'; g.fillRect(200, y, 470, 48); g.fillStyle = q.c; g.fillRect(200, y, 470 * u, 48); LAB.txt(g, u >= 1 ? tm(i) : q.v ? F(u * s.P.d, 0) + ' m' : '0 m', W - 56, y + 24, 36, u >= 1 ? '#7fe0a0' : C.M, 750, 'right'); }); }); },
        read: () => ({ r: { k0: stat(0), k1: stat(1), k2: stat(2), k3: stat(3) }, table: { head: ['Medium', 'State', { t: 'Speed (m/s)', c: 'cyan' }, { t: 'Time (s)', c: 'net' }], rows: L.map((q, i) => [q.n, ['Solid', 'Liquid', 'Gas', 'Vacuum'][i], q.v ? (i ? '' : 'about ') + q.v : 'no sound', done ? q.v ? F(done / q.v, 3) : 'never' : '–']) },
          verdict: s.t <= T0 ? ['equation', 'Same knock, same moment', 'Predict: which lamp lights first?'] : s.done ? ['equation rest', `Air: ${s.P.d} m ÷ 343 m/s = ${F(r.time(2), 2)} s`, 'Particles in solids are bound tightly, so a push passes on fastest there.'] : ['equation', r.pos(0, s.t) < 1 ? 'The knock is on its way' : r.pos(1, s.t) < 1 ? 'Steel has finished first' : 'Water is second, air is still running', 'The orange ring shows how far the knock has come.'] }),
        labels: [...L.map((q, i) => ({ cls: ['', 'cyan', 'teal', 'amber'][i], pr: 9 - i, text: () => ['Steel (solid)', 'Water (liquid)', 'Air (gas)', 'Empty (vacuum)'][i], at: vec(() => r.at.lane(i)), lift: 4 }))] });
      return LAB.source(s, () => r);
    }
  });

  /* ---------- 6 ---------- */
  const got = new Set(), MIS = {
    1: { n: 'Moon', rig: 'moon', x: -.36, fix: { m: 'apart' }, q: 'Two astronauts stand on the Moon with their radios off. One shouts. Does the other hear it?', ok: 0, why: 'The Moon has almost no air. Between the helmets there is no medium. Radios still work, because radio signals do not need a medium.', no: 'Look at the space between the helmets. What is in it?', a: 'Astronaut A shouts', b: 'Astronaut B' },
    2: { n: 'Helmets', rig: 'moon', x: -.36, fix: { m: 'touch' }, q: 'Now they press their helmets together. Can B hear A?', ok: 1, why: 'The vibration passes from helmet to helmet. The solid helmets are the medium.', no: 'The helmets touch. What can a solid do?', a: 'Astronaut A shouts', b: 'Astronaut B' },
    3: { n: 'Tank', rig: 'tank', x: -.36, fix: { a: 'water', b: 'water', q: 3 }, q: 'A loudspeaker plays under water. Does the microphone under water pick it up?', ok: 1, why: 'Water is a liquid, and liquids carry sound well.', no: 'Water particles are close together. Can they pass a push on?', a: 'Loudspeaker', b: 'Microphone' },
    4: { n: 'Telephone', rig: 'phone', x: -.34, fix: { m: 'slack', q: 3 }, q: 'The string of this telephone hangs loosely. Does the string carry the voice to the second cup?', ok: 0, why: 'A loose string gives way, so it cannot pull on the second cup.', no: 'Compare with the tight string in tab 3.', a: 'First cup', b: 'Second cup' },
    5: { n: 'Tube', rig: 'air', x: -.30, fix: { a: 'tone', m: 'none' }, q: 'All air was taken out of this tube. Does the tone reach the other end?', ok: 0, why: 'In a vacuum there are no particles to pass the push on.', no: 'What would the loudspeaker push?', a: 'Loudspeaker', b: 'Far end' }
  }, KEYS = [1, 2, 3, 4, 5];
  LAB.tabs.push({
    nav: 'Challenge', title: 'Will the sound arrive?', startLabel: 'Test it', again: 'Test it again', pips: 5, hold: 2.2, explain: 'Five places, one question. Look for a medium between the source and the listener, decide, and see what happens.',
    params: [{ key: 'k', type: 'choice', label: 'Place', def: 1, physical: true, options: KEYS.map(v => ({ v, label: v + ' ' + MIS[v].n })) }, { key: 'ans', type: 'choice', label: 'Your prediction', def: -1, options: [{ v: 1, label: 'Yes, it arrives' }, { v: 0, label: 'No, it does not' }] }, { key: 'go', type: 'pad', label: 'Continue', options: [{ v: 'next', label: 'Next place' }] }],
    reads: [{ k: 'o', label: 'Place' }, { k: 'a', label: 'Your prediction', c: 'net' }, { k: 'v', label: 'Source', c: 'amber' }, { k: 's', label: 'Sound arrives', c: 'cyan' }],
    steps: ['Read the question in the box below.', 'Look between source and listener. Is there a medium?', 'Choose Yes or No. The test starts at once.', 'Can you get all five right?'],
    remember: ['Solids, liquids and gases can all carry sound.', 'A vacuum cannot.', 'The vibration must be able to pass from particle to particle.'],
    auto: KEYS.map(k => ({ set: { k, ans: -1 }, say: ['', 'On the Moon: does the shout arrive?', 'Helmets touching: does it arrive now?', 'Under water: does it arrive?', 'Loose string: does it arrive?', 'Empty tube: does the tone arrive?'][k] })),
    note: 'Slow motion, and movement wider than real. Simplified: tiny amounts of sound that travel other ways are left out.',
    build() {
      const s = LAB.stage(), made = {}, mon = s.display(1.08, -.80, -.36), c = cols(s, 1.02, .08, 1.28, .0), M = () => MIS[s.P.k], get = () => { const n = M().rig; if (!made[n]) { const h = s.root.children.length; made[n] = LAB.rigs[n](s, M().x, .02); if (n === 'air') s.mic([.50, .62, 0], [-.3, .62, 0]); made[n].parts = s.root.children.slice(h); } return made[n]; };
      const ends = r => ({ moon: [r.at.a, r.at.b], tank: [r.at.spk, r.at.mic], phone: [r.at.a, r.at.b], air: [r.at.src, r.at.end] })[M().rig];
      Object.assign(s, { cam: { target: [.02, .62, 0], dir: [.04, .20, 1], w: 3.05, h: 1.76, wNarrow: 2.95, tNarrow: [-.02, .72, 0] }, passed: () => got, manual() { s.P.ans = -1; s.reset(); }, targets: () => [get().g],
        onParam(k) { if (k === 'k') { s.P.ans = -1; return ''; } if (s.P.ans === M().ok) got.add(s.P.k); return 'play'; }, action(k, a) { if (a === 'next') { s.P.k = s.P.k % 5 + 1; s.P.ans = -1; s.reset(); return 'stop'; } },
        sync() { const r = get(); for (const k in made) made[k].parts.forEach(o => { o.visible = made[k] === r; }); r.draw(s.t); c.set([s.level(), s.rec()]); const a = s.P.ans, m = M(); LAB.duo(mon, s, r, { a: m.a, b: m.b, span: r.end(), key: a, foot: a < 0 ? 'Will the sound arrive?' : a === m.ok ? 'YOUR PREDICTION IS CORRECT' : 'NOT YET' }); },
        read() { const m = M(), a = s.P.ans; return { r: { o: m.n, a: a < 0 ? 'Not yet' : a ? 'Yes' : 'No', v: s.vib() ? 'Vibrating' : 'Still', s: heard(s) }, verdict: a < 0 ? ['equation', `Place ${s.P.k}: ${m.n}`, m.q] : a === m.ok ? ['equation rest', 'Correct', m.why] : ['equation', 'Not yet', m.no] }; },
        labels: [{ cls: 'amber', pr: 9, text: () => M().a, at: v => v.set(...ends(get())[0]), lift: 14 }, { cls: 'teal', pr: 8, text: () => M().b, at: v => v.set(...ends(get())[1]), lift: 14 }, { cls: 'cyan', pr: 6, text: () => M().rig === 'moon' ? s.P.k === 1 ? 'No air here' : 'Helmets touch' : '', at: v => v.set(...(made.moon ? made.moon.at.gap : [0, 0, 0])), lift: -50 }, ...c.labels] });
      const o = LAB.source(s, get), r0 = o.reset; o.reset = () => { Object.assign(s.P, { m: undefined, a: undefined, b: undefined }, M().fix); r0(); }; return o;
    }
  });
})();
/* ===== app ===== */
/* Interface, Auto/Manual control and the main loop. */
(function () {
  const E = LAB.engine, K = LAB.kit, $ = id => document.getElementById(id), el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.textContent = h; return e; };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const PAGES = ['jar', 'air', 'phone', 'water', 'race', 'challenge'];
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
    if (!['dais', 'kit', 'tools', 'jar', 'tubes', 'tank', 'lanes', 'moon', 'speakerfull'].every(k => window.LAB_ASSETS && LAB_ASSETS[k])) { const m = $('msg'); m.hidden = false; m.textContent = 'The laboratory could not be loaded. Keep the assets folder next to index.html.'; return; }
    $('zin').onclick = () => E.zoom(.8); $('zout').onclick = () => E.zoom(1.25); $('home').onclick = () => E.home();
    $('gl').addEventListener('keydown', e => { const f = { ArrowLeft: () => E.orbit(-.12, 0), ArrowRight: () => E.orbit(.12, 0), ArrowUp: () => E.orbit(0, -.08), ArrowDown: () => E.orbit(0, .08), '+': () => E.zoom(.8), '=': () => E.zoom(.8), '-': () => E.zoom(1.25), '0': () => E.home(), ' ': A.play }[e.key]; if (f) { e.preventDefault(); f(); } });
    new IntersectionObserver(x => { visible = x[x.length - 1].isIntersecting; E.dirty = true; }).observe($('stage'));
    document.addEventListener('visibilitychange', () => { E.dirty = true; if (document.hidden) LAB.sound.hush(); });
    A.select(0); A.ready = true; requestAnimationFrame(frame);
  }
  start();
})();
